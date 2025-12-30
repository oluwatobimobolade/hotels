import React from 'react';
import { DashboardLayout } from '@/components/layouts/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function HousekeepingPage() {
    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-bold">Housekeeping</h1>
                    <p className="text-muted-foreground">Manage cleaning tasks and room status</p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Housekeeping Tasks</CardTitle>
                        <CardDescription>View and manage room cleaning assignments</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">
                            Housekeeping task management interface will be displayed here.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}
