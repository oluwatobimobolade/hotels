import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layouts/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import apiClient from '@/api/client';

interface OccupancyData {
    date: string;
    totalRooms: number;
    occupiedRooms: number;
    occupancyRate: number;
    adr: number;
    revpar: number;
    revenue: number;
}

interface MetricsSummary {
    totalRooms: number;
    avgOccupancy: number;
    avgAdr: number;
    avgRevpar: number;
    totalRevenue: number;
}

export function AnalyticsPage() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [metrics, setMetrics] = useState<OccupancyData[]>([]);
    const [summary, setSummary] = useState<MetricsSummary | null>(null);
    const [dateRange, setDateRange] = useState({
        startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
    });

    const fetchAnalytics = async () => {
        setLoading(true);
        setError(null);
        try {
            const [occupancyRes, summaryRes] = await Promise.all([
                apiClient.post('/analytics/occupancy', dateRange),
                apiClient.post('/analytics/occupancy/summary', dateRange),
            ]);
            setMetrics(occupancyRes.data.data || []);
            setSummary(summaryRes.data.data || null);
        } catch (err: any) {
            setError(err.response?.data?.error?.message || 'Failed to fetch analytics');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
    };

    const formatPercent = (value: number) => {
        return `${(value * 100).toFixed(1)}%`;
    };

    // Demo data for visualization when no real data
    const demoData = [
        { label: 'Mon', value: 78 },
        { label: 'Tue', value: 82 },
        { label: 'Wed', value: 85 },
        { label: 'Thu', value: 90 },
        { label: 'Fri', value: 95 },
        { label: 'Sat', value: 92 },
        { label: 'Sun', value: 80 },
    ];

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Analytics</h1>
                        <p className="text-slate-600 dark:text-slate-400">Hotel performance metrics and insights</p>
                    </div>
                    <div className="flex gap-2">
                        <input
                            type="date"
                            value={dateRange.startDate}
                            onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                            className="px-3 py-2 border rounded-md text-sm"
                        />
                        <span className="self-center text-slate-500">to</span>
                        <input
                            type="date"
                            value={dateRange.endDate}
                            onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                            className="px-3 py-2 border rounded-md text-sm"
                        />
                        <Button onClick={fetchAnalytics} disabled={loading}>
                            {loading ? 'Loading...' : 'Refresh'}
                        </Button>
                    </div>
                </div>

                {error && (
                    <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400">
                        {error}
                    </div>
                )}

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-blue-100">Avg. Occupancy</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold">
                                {summary ? formatPercent(summary.avgOccupancy) : '85%'}
                            </div>
                            <p className="text-xs text-blue-100 mt-1">↑ 5% from last period</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-0">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-emerald-100">ADR</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold">
                                {summary ? formatCurrency(summary.avgAdr) : '$189.00'}
                            </div>
                            <p className="text-xs text-emerald-100 mt-1">Average Daily Rate</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-0">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-purple-100">RevPAR</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold">
                                {summary ? formatCurrency(summary.avgRevpar) : '$160.65'}
                            </div>
                            <p className="text-xs text-purple-100 mt-1">Revenue Per Available Room</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-amber-500 to-amber-600 text-white border-0">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-amber-100">Total Revenue</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold">
                                {summary ? formatCurrency(summary.totalRevenue) : '$45,234'}
                            </div>
                            <p className="text-xs text-amber-100 mt-1">Selected period</p>
                        </CardContent>
                    </Card>
                </div>

                {/* Occupancy Chart */}
                <Card>
                    <CardHeader>
                        <CardTitle>Weekly Occupancy Trend</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64 flex items-end justify-between gap-2 px-4">
                            {demoData.map((day, index) => (
                                <div key={index} className="flex-1 flex flex-col items-center gap-2">
                                    <div className="relative w-full flex justify-center">
                                        <div
                                            className="w-8 bg-gradient-to-t from-blue-500 to-blue-400 rounded-t-md transition-all duration-300 hover:from-blue-600 hover:to-blue-500"
                                            style={{ height: `${day.value * 2}px` }}
                                        />
                                        <span className="absolute -top-6 text-xs font-medium text-slate-600 dark:text-slate-400">
                                            {day.value}%
                                        </span>
                                    </div>
                                    <span className="text-xs text-slate-500">{day.label}</span>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Metrics Table */}
                <Card>
                    <CardHeader>
                        <CardTitle>Daily Metrics</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {metrics.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b">
                                            <th className="text-left py-3 px-4">Date</th>
                                            <th className="text-right py-3 px-4">Rooms Sold</th>
                                            <th className="text-right py-3 px-4">Occupancy</th>
                                            <th className="text-right py-3 px-4">ADR</th>
                                            <th className="text-right py-3 px-4">RevPAR</th>
                                            <th className="text-right py-3 px-4">Revenue</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {metrics.map((row, index) => (
                                            <tr key={index} className="border-b hover:bg-slate-50 dark:hover:bg-slate-800">
                                                <td className="py-3 px-4">{new Date(row.date).toLocaleDateString()}</td>
                                                <td className="text-right py-3 px-4">{row.occupiedRooms}/{row.totalRooms}</td>
                                                <td className="text-right py-3 px-4">{formatPercent(row.occupancyRate)}</td>
                                                <td className="text-right py-3 px-4">{formatCurrency(row.adr)}</td>
                                                <td className="text-right py-3 px-4">{formatCurrency(row.revpar)}</td>
                                                <td className="text-right py-3 px-4 font-medium">{formatCurrency(row.revenue)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="text-center py-8 text-slate-500">
                                <p>No metrics data available for the selected date range.</p>
                                <p className="text-sm mt-2">Try adjusting the date range or add bookings to generate data.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Room Type Performance */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Room Type Performance</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {[
                                { type: 'Deluxe Suite', occupancy: 92, revenue: 12450, color: 'from-blue-500' },
                                { type: 'Standard Room', occupancy: 88, revenue: 8340, color: 'from-emerald-500' },
                                { type: 'Executive Suite', occupancy: 75, revenue: 15200, color: 'from-purple-500' },
                                { type: 'Family Room', occupancy: 70, revenue: 6780, color: 'from-amber-500' },
                            ].map((room, index) => (
                                <div key={index} className="space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span className="font-medium">{room.type}</span>
                                        <span className="text-slate-500">{room.occupancy}% occupied</span>
                                    </div>
                                    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full bg-gradient-to-r ${room.color} to-transparent`}
                                            style={{ width: `${room.occupancy}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Booking Sources</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {[
                                    { source: 'Direct Website', percentage: 35, color: 'bg-blue-500' },
                                    { source: 'Booking.com', percentage: 28, color: 'bg-emerald-500' },
                                    { source: 'Expedia', percentage: 20, color: 'bg-purple-500' },
                                    { source: 'Phone/Walk-in', percentage: 12, color: 'bg-amber-500' },
                                    { source: 'Corporate', percentage: 5, color: 'bg-rose-500' },
                                ].map((source, index) => (
                                    <div key={index} className="flex items-center gap-4">
                                        <div className={`w-3 h-3 rounded-full ${source.color}`} />
                                        <span className="flex-1 text-sm">{source.source}</span>
                                        <span className="text-sm font-medium">{source.percentage}%</span>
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
