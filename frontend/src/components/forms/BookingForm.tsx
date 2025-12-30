import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { format, addDays } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useBookingStore } from '@/stores/bookingStore';
import type { CreateBookingInput, RoomType } from '@/types';

interface BookingFormProps {
    roomTypes: RoomType[];
    onSuccess?: () => void;
}

export function BookingForm({ roomTypes, onSuccess }: BookingFormProps) {
    const { createBooking, isLoading, error } = useBookingStore();
    const [submitError, setSubmitError] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<CreateBookingInput>({
        defaultValues: {
            adults: 1,
            children: 0,
            checkInDate: format(addDays(new Date(), 1), 'yyyy-MM-dd'),
            checkOutDate: format(addDays(new Date(), 3), 'yyyy-MM-dd'),
        },
    });

    const onSubmit = async (data: CreateBookingInput) => {
        setSubmitError(null);
        try {
            await createBooking(data);
            reset();
            onSuccess?.();
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'Failed to create booking');
        }
    };

    return (
        <Card className="w-full max-w-2xl">
            <CardHeader>
                <CardTitle>New Booking</CardTitle>
                <CardDescription>Create a new reservation for a guest</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    {/* Guest Information */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-medium">Guest Information</h3>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="guestFirstName">First Name *</Label>
                                <Input
                                    id="guestFirstName"
                                    {...register('guestFirstName', { required: 'First name is required' })}
                                    placeholder="John"
                                />
                                {errors.guestFirstName && (
                                    <p className="text-sm text-destructive">{errors.guestFirstName.message}</p>
                                )}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="guestLastName">Last Name *</Label>
                                <Input
                                    id="guestLastName"
                                    {...register('guestLastName', { required: 'Last name is required' })}
                                    placeholder="Doe"
                                />
                                {errors.guestLastName && (
                                    <p className="text-sm text-destructive">{errors.guestLastName.message}</p>
                                )}
                            </div>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="guestEmail">Email *</Label>
                                <Input
                                    id="guestEmail"
                                    type="email"
                                    {...register('guestEmail', {
                                        required: 'Email is required',
                                        pattern: {
                                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                            message: 'Invalid email address',
                                        },
                                    })}
                                    placeholder="john@example.com"
                                />
                                {errors.guestEmail && (
                                    <p className="text-sm text-destructive">{errors.guestEmail.message}</p>
                                )}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="guestPhone">Phone</Label>
                                <Input
                                    id="guestPhone"
                                    {...register('guestPhone')}
                                    placeholder="+1-555-0101"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Booking Details */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-medium">Booking Details</h3>
                        <div className="space-y-2">
                            <Label htmlFor="roomTypeId">Room Type *</Label>
                            <select
                                id="roomTypeId"
                                {...register('roomTypeId', { required: 'Room type is required' })}
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                <option value="">Select a room type</option>
                                {roomTypes.map((rt) => (
                                    <option key={rt.id} value={rt.id}>
                                        {rt.name} - ${rt.baseRate}/night
                                    </option>
                                ))}
                            </select>
                            {errors.roomTypeId && (
                                <p className="text-sm text-destructive">{errors.roomTypeId.message}</p>
                            )}
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="checkInDate">Check-in Date *</Label>
                                <Input
                                    id="checkInDate"
                                    type="date"
                                    {...register('checkInDate', { required: 'Check-in date is required' })}
                                />
                                {errors.checkInDate && (
                                    <p className="text-sm text-destructive">{errors.checkInDate.message}</p>
                                )}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="checkOutDate">Check-out Date *</Label>
                                <Input
                                    id="checkOutDate"
                                    type="date"
                                    {...register('checkOutDate', { required: 'Check-out date is required' })}
                                />
                                {errors.checkOutDate && (
                                    <p className="text-sm text-destructive">{errors.checkOutDate.message}</p>
                                )}
                            </div>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="adults">Adults *</Label>
                                <Input
                                    id="adults"
                                    type="number"
                                    min="1"
                                    max="10"
                                    {...register('adults', {
                                        required: 'Number of adults is required',
                                        min: { value: 1, message: 'At least 1 adult required' },
                                        valueAsNumber: true,
                                    })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="children">Children</Label>
                                <Input
                                    id="children"
                                    type="number"
                                    min="0"
                                    max="10"
                                    {...register('children', { valueAsNumber: true })}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="specialRequests">Special Requests</Label>
                            <textarea
                                id="specialRequests"
                                {...register('specialRequests')}
                                className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                placeholder="Late check-in, dietary requirements, etc."
                            />
                        </div>
                    </div>

                    {/* Error Display */}
                    {(error || submitError) && (
                        <div className="rounded-md bg-destructive/10 p-4 text-destructive">
                            {error || submitError}
                        </div>
                    )}

                    {/* Submit Button */}
                    <div className="flex justify-end gap-4">
                        <Button type="button" variant="outline" onClick={() => reset()}>
                            Reset
                        </Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? 'Creating...' : 'Create Booking'}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
