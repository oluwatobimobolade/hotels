import { prisma } from '../config';
import type { OccupancyMetrics, HousekeepingMetrics } from '../types';

/**
 * Analytics Service (SQLite Compatible)
 * Provides hotel performance metrics using Prisma queries instead of raw SQL
 */
export class AnalyticsService {
  /**
   * Get occupancy metrics for a date range
   * Calculates: Occupancy Rate, ADR (Average Daily Rate), RevPAR (Revenue Per Available Room)
   */
  async getOccupancyMetrics(
    hotelId: string,
    startDate: Date,
    endDate: Date
  ): Promise<OccupancyMetrics[]> {
    // Get total rooms for the hotel
    const totalRooms = await prisma.room.count({
      where: { hotel_id: hotelId, is_active: true },
    });

    // Get all bookings in the date range
    const bookings = await prisma.booking.findMany({
      where: {
        hotel_id: hotelId,
        status: { in: ['CHECKED_IN', 'CHECKED_OUT', 'CONFIRMED'] },
        check_in_date: { lte: endDate },
        check_out_date: { gt: startDate },
      },
      include: {
        room_type: true,
      },
    });

    // Generate date range
    const dates: Date[] = [];
    const current = new Date(startDate);
    while (current <= endDate) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    // Calculate metrics for each day
    return dates.map((date) => {
      const dateStr = date.toISOString().split('T')[0];

      // Find bookings active on this date
      const activeBookings = bookings.filter((b) => {
        const checkIn = new Date(b.check_in_date);
        const checkOut = new Date(b.check_out_date);
        return checkIn <= date && checkOut > date;
      });

      const occupiedRooms = activeBookings.length;
      const revenue = activeBookings.reduce((sum, b) => {
        const nights = Math.ceil(
          (new Date(b.check_out_date).getTime() - new Date(b.check_in_date).getTime()) /
          (1000 * 60 * 60 * 24)
        );
        return sum + (b.total_amount / nights);
      }, 0);

      const roomCount = totalRooms || 1;
      const occupancyRate = (occupiedRooms / roomCount) * 100;
      const adr = occupiedRooms > 0 ? revenue / occupiedRooms : 0;
      const revpar = revenue / roomCount;

      return {
        date: dateStr,
        totalRooms: roomCount,
        occupiedRooms,
        occupancyRate: Math.round(occupancyRate * 100) / 100,
        adr: Math.round(adr * 100) / 100,
        revpar: Math.round(revpar * 100) / 100,
        revenue: Math.round(revenue * 100) / 100,
      };
    });
  }

  /**
   * Get aggregate occupancy stats for a period
   */
  async getOccupancySummary(
    hotelId: string,
    startDate: Date,
    endDate: Date
  ): Promise<{
    averageOccupancy: number;
    averageAdr: number;
    averageRevpar: number;
    totalRevenue: number;
    totalRoomNights: number;
    occupiedRoomNights: number;
    averageLengthOfStay: number;
  }> {
    // Get total rooms
    const totalRooms = await prisma.room.count({
      where: { hotel_id: hotelId, is_active: true },
    });

    // Calculate period days
    const periodDays = Math.ceil(
      (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
    ) + 1;

    // Get bookings in period
    const bookings = await prisma.booking.findMany({
      where: {
        hotel_id: hotelId,
        status: { in: ['CHECKED_IN', 'CHECKED_OUT', 'CONFIRMED'] },
        check_in_date: { lte: endDate },
        check_out_date: { gt: startDate },
      },
    });

    // Calculate metrics
    let occupiedRoomNights = 0;
    let totalRevenue = 0;
    let totalNights = 0;

    bookings.forEach((b) => {
      const checkIn = new Date(Math.max(new Date(b.check_in_date).getTime(), startDate.getTime()));
      const checkOut = new Date(Math.min(new Date(b.check_out_date).getTime(), endDate.getTime()));
      const nightsInPeriod = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));

      const bookingNights = Math.ceil(
        (new Date(b.check_out_date).getTime() - new Date(b.check_in_date).getTime()) /
        (1000 * 60 * 60 * 24)
      );

      occupiedRoomNights += nightsInPeriod;
      totalRevenue += b.total_amount;
      totalNights += bookingNights;
    });

    const totalRoomNights = (totalRooms || 1) * periodDays;
    const averageOccupancy = (occupiedRoomNights / totalRoomNights) * 100;
    const averageAdr = occupiedRoomNights > 0 ? totalRevenue / occupiedRoomNights : 0;
    const averageRevpar = totalRevenue / totalRoomNights;
    const averageLengthOfStay = bookings.length > 0 ? totalNights / bookings.length : 0;

    return {
      averageOccupancy: Math.round(averageOccupancy * 100) / 100,
      averageAdr: Math.round(averageAdr * 100) / 100,
      averageRevpar: Math.round(averageRevpar * 100) / 100,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalRoomNights,
      occupiedRoomNights,
      averageLengthOfStay: Math.round(averageLengthOfStay * 100) / 100,
    };
  }

  /**
   * Get housekeeping performance metrics
   */
  async getHousekeepingMetrics(
    hotelId: string,
    startDate: Date,
    endDate: Date
  ): Promise<HousekeepingMetrics[]> {
    // Get all housekeeping tasks in the period
    const tasks = await prisma.housekeepingTask.findMany({
      where: {
        hotel_id: hotelId,
        scheduled_for: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    // Generate date range
    const dates: Date[] = [];
    const current = new Date(startDate);
    while (current <= endDate) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    // Calculate metrics for each day
    return dates.map((date) => {
      const dateStr = date.toISOString().split('T')[0];

      // Filter tasks for this date
      const dayTasks = tasks.filter((t) => {
        const taskDate = new Date(t.scheduled_for);
        return taskDate.toISOString().split('T')[0] === dateStr;
      });

      const completedTasks = dayTasks.filter(
        (t) => t.status === 'COMPLETED' || t.status === 'VERIFIED'
      );

      const durations = dayTasks
        .filter((t) => t.duration_minutes != null)
        .map((t) => t.duration_minutes!);

      const avgDuration = durations.length > 0
        ? durations.reduce((a, b) => a + b, 0) / durations.length
        : 0;

      return {
        date: dateStr,
        totalTasks: dayTasks.length,
        completedTasks: completedTasks.length,
        averageDurationMinutes: Math.round(avgDuration * 10) / 10,
        tasksByPriority: {
          low: dayTasks.filter((t) => t.priority === 'LOW').length,
          medium: dayTasks.filter((t) => t.priority === 'MEDIUM').length,
          high: dayTasks.filter((t) => t.priority === 'HIGH').length,
          urgent: dayTasks.filter((t) => t.priority === 'URGENT').length,
        },
      };
    });
  }
}

export const analyticsService = new AnalyticsService();
