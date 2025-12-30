import React from 'react';
import { DashboardLayout } from '@/components/layouts/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthStore } from '@/stores/authStore';
import { Calendar, Users, DoorOpen, TrendingUp } from 'lucide-react';

export function DashboardPage() {
    const { user } = useAuthStore();

    const stats = [
        {
            title: "Today's Check-ins",
            value: '8',
            description: '+2 from yesterday',
            icon: Calendar,
        },
        {
            title: 'Occupied Rooms',
            value: '15/20',
            description: '75% occupancy',
            icon: DoorOpen,
        },
        {
            title: 'Active Guests',
            value: '23',
            description: '3 VIP guests',
            icon: Users,
        },
        {
            title: 'Revenue Today',
            value: '$2,845',
            description: '+12% from average',
            icon: TrendingUp,
        },
    ];

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-bold">
                        Welcome back, {user?.firstName}!
                    </h1>
                    <p className="text-muted-foreground">
                        Here's what's happening at {user?.hotelName} today.
                    </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {stats.map((stat) => {
                        const Icon = stat.icon;
                        return (
                            <Card key={stat.title}>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">
                                        {stat.title}
                                    </CardTitle>
                                    <Icon className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{stat.value}</div>
                                    <p className="text-xs text-muted-foreground">
                                        {stat.description}
                                    </p>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Recent Bookings</CardTitle>
                            <CardDescription>Latest reservation activity</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {[
                                    { name: 'John Doe', room: 'Deluxe 301', date: 'Dec 15-18' },
                                    { name: 'Jane Smith', room: 'Suite 501', date: 'Dec 16-20' },
                                    { name: 'Bob Wilson', room: 'Standard 102', date: 'Dec 17-19' },
                                ].map((booking, i) => (
                                    <div
                                        key={i}
                                        className="flex items-center justify-between rounded-md border p-3"
                                    >
                                        <div>
                                            <p className="font-medium">{booking.name}</p>
                                            <p className="text-sm text-muted-foreground">
                                                {booking.room}
                                            </p>
                                        </div>
                                        <span className="text-sm text-muted-foreground">
                                            {booking.date}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Housekeeping Tasks</CardTitle>
                            <CardDescription>Pending tasks for today</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {[
                                    { room: 'Room 102', task: 'Daily Cleaning', status: 'Pending' },
                                    { room: 'Room 103', task: 'Checkout Cleaning', status: 'In Progress' },
                                    { room: 'Room 201', task: 'Deep Cleaning', status: 'Pending' },
                                ].map((task, i) => (
                                    <div
                                        key={i}
                                        className="flex items-center justify-between rounded-md border p-3"
                                    >
                                        <div>
                                            <p className="font-medium">{task.room}</p>
                                            <p className="text-sm text-muted-foreground">
                                                {task.task}
                                            </p>
                                        </div>
                                        <span
                                            className={`rounded-full px-2 py-1 text-xs ${task.status === 'In Progress'
                                                    ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100'
                                                    : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100'
                                                }`}
                                        >
                                            {task.status}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </DashboardLayout>
    );
}
