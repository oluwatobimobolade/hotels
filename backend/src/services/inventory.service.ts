import { prisma } from '../config';
import { Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { NotFoundError } from '../middleware';

/**
 * Inventory Service
 * Handles inventory management
 */
export class InventoryService {
    /**
     * List inventory items
     */
    async listItems(
        hotelId: string,
        options: {
            category?: string;
            lowStock?: boolean;
            search?: string;
            page: number;
            pageSize: number;
        }
    ) {
        const where: Prisma.InventoryItemWhereInput = { hotel_id: hotelId };

        if (options.category) {
            where.category = options.category as Prisma.EnumInventoryCategoryFilter;
        }

        if (options.lowStock) {
            where.quantity = { lte: prisma.inventoryItem.fields.min_quantity };
        }

        if (options.search) {
            where.OR = [
                { name: { contains: options.search, mode: 'insensitive' } },
                { sku: { contains: options.search, mode: 'insensitive' } },
            ];
        }

        const [items, total] = await Promise.all([
            prisma.inventoryItem.findMany({
                where,
                orderBy: { name: 'asc' },
                skip: (options.page - 1) * options.pageSize,
                take: options.pageSize,
            }),
            prisma.inventoryItem.count({ where }),
        ]);

        return {
            items: items.map((item) => ({
                id: item.id,
                name: item.name,
                sku: item.sku,
                category: item.category,
                description: item.description,
                unit: item.unit,
                quantity: item.quantity,
                minQuantity: item.min_quantity,
                maxQuantity: item.max_quantity,
                unitCost: item.unit_cost?.toNumber() || null,
                supplier: item.supplier,
                location: item.location,
                isLowStock: item.quantity <= item.min_quantity,
                lastRestocked: item.last_restocked?.toISOString() || null,
            })),
            total,
        };
    }

    /**
     * Update inventory quantity
     */
    async updateQuantity(
        itemId: string,
        hotelId: string,
        quantityChange: number,
        reason: string,
        userId?: string
    ) {
        return await prisma.$transaction(async (tx) => {
            const item = await tx.inventoryItem.findFirst({
                where: { id: itemId, hotel_id: hotelId },
            });

            if (!item) {
                throw new NotFoundError('Inventory item');
            }

            const newQuantity = item.quantity + quantityChange;

            if (newQuantity < 0) {
                throw new Error('Insufficient quantity');
            }

            // Create transaction record
            await tx.inventoryTransaction.create({
                data: {
                    id: uuidv4(),
                    inventory_id: itemId,
                    quantity_change: quantityChange,
                    reason,
                    created_by_id: userId || null,
                },
            });

            // Update item quantity
            const updatedItem = await tx.inventoryItem.update({
                where: { id: itemId },
                data: {
                    quantity: newQuantity,
                    last_restocked: quantityChange > 0 ? new Date() : undefined,
                },
            });

            return {
                id: updatedItem.id,
                name: updatedItem.name,
                previousQuantity: item.quantity,
                newQuantity: updatedItem.quantity,
                change: quantityChange,
            };
        });
    }

    /**
     * Get low stock alerts
     */
    async getLowStockAlerts(hotelId: string) {
        const items = await prisma.$queryRaw<
            Array<{
                id: string;
                name: string;
                sku: string;
                category: string;
                quantity: number;
                min_quantity: number;
                unit: string;
            }>
        >`
      SELECT id, name, sku, category, quantity, min_quantity, unit
      FROM inventory_items
      WHERE hotel_id = ${hotelId}::uuid
        AND quantity <= min_quantity
      ORDER BY (quantity::float / NULLIF(min_quantity, 0)) ASC
    `;

        return items.map((item) => ({
            id: item.id,
            name: item.name,
            sku: item.sku,
            category: item.category,
            currentQuantity: item.quantity,
            minimumQuantity: item.min_quantity,
            unit: item.unit,
            shortfall: item.min_quantity - item.quantity,
        }));
    }
}

export const inventoryService = new InventoryService();
