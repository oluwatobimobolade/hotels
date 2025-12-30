import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layouts/DashboardLayout';
import { BookingForm } from '@/components/forms/BookingForm';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBookingStore } from '@/stores/bookingStore';
import { Plus, X } from 'lucide-react';

export function BookingsPage() {
    const { bookings, roomTypes, fetchBookings, fetchRoomTypes, isLoading } = useBookingStore();
    const [showForm, setShowForm] = useState(false);

    useEffect(() => {
        fetchBookings();
        fetchRoomTypes();
    }, [fetchBookings, fetchRoomTypes]);

    const getStatusColor = (status: string) => {
        const colors: Record<string, string> = {
            PENDING: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100',
            CONFIRMED: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100',
            CHECKED_IN: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100',
            CHECKED_OUT: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100',
            CANCELLED: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100',
        };
        return colors[status] || colors.PENDING;
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">Bookings</h1>
                        <p className="text-muted-foreground">Manage hotel reservations</p>
                    </div>
                    <Button onClick={() => setShowForm(!showForm)}>
                        {showForm ? (
                            <>
                                <X className="mr-2 h-4 w-4" /> Close Form
                            </>
                        ) : (
                            <>
                                <Plus className="mr-2 h-4 w-4" /> New Booking
                            </>
                        )}
                    </Button>
                </div>

                {showForm && (
                    <BookingForm
                        roomTypes={roomTypes}
                        onSuccess={() => {
                            setShowForm(false);
                            fetchBookings();
                        }}
                    />
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>All Bookings</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {isLoading ? (
                            <div className="py-8 text-center text-muted-foreground">
                                Loading bookings...
                            </div>
                        ) : bookings.length === 0 ? (
                            <div className="py-8 text-center text-muted-foreground">
                                No bookings found. Create your first booking!
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b">
                                            <th className="py-3 text-left text-sm font-medium">Booking #</th>
                                            <th className="py-3 text-left text-sm font-medium">Guest</th>
                                            <th className="py-3 text-left text-sm font-medium">Room Type</th>
                                            <th className="py-3 text-left text-sm font-medium">Dates</th>
                                            <th className="py-3 text-left text-sm font-medium">Status</th>
                                            <th className="py-3 text-left text-sm font-medium">Total</th>
                                            <th className="py-3 text-left text-sm font-medium">Room</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {bookings.map((booking) => (
                                            <tr key={booking.id} className="border-b last:border-0">
                                                <td className="py-3 font-mono text-sm">{booking.bookingNumber}</td>
                                                <td className="py-3">
                                                    <div>
                                                        <p className="font-medium">
                                                            {booking.guest.firstName} {booking.guest.lastName}
                                                        </p>
                                                        <p className="text-sm text-muted-foreground">{booking.guest.email}</p>
                                                    </div>
                                                </td>
                                                <td className="py-3">{booking.roomType.name}</td>
                                                <td className="py-3 text-sm">
                                                    {booking.checkInDate} → {booking.checkOutDate}
                                                    <br />
                                                    <span className="text-muted-foreground">{booking.nights} nights</span>
                                                </td>
                                                <td className="py-3">
                                                    <span className={`rounded-full px-2 py-1 text-xs ${getStatusColor(booking.status)}`}>
                                                        {booking.status}
                                                    </span>
                                                </td>
                                                <td className="py-3 font-medium">${booking.totalAmount.toFixed(2)}</td>
                                                <td className="py-3">
                                                    {booking.allocatedRoom ? (
                                                        <span className="font-mono">{booking.allocatedRoom.roomNumber}</span>
                                                    ) : (
                                                        <span className="text-muted-foreground">Not assigned</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}
