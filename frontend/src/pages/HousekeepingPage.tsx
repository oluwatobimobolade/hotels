import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layouts/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useHousekeepingStore } from '@/stores/housekeepingStore';
import { roomApi } from '@/api/booking.api';
import type { Room } from '@/types';
import { Plus, CheckCircle, AlertTriangle } from 'lucide-react';

export function HousekeepingPage() {
    const { tasks, fetchTasks, createTask, updateTaskStatus, isLoading } = useHousekeepingStore();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [rooms, setRooms] = useState<Room[]>([]);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [newTask, setNewTask] = useState({
        roomId: '',
        taskType: 'CLEANING',
        priority: 'MEDIUM',
        description: '',
    });

    useEffect(() => {
        fetchTasks();
        // Fetch rooms for dropdown
        roomApi.list().then(setRooms).catch(console.error);
    }, [fetchTasks]);

    const handleCreateTask = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitError(null);

        if (!newTask.roomId) {
            setSubmitError("Please select a room");
            return;
        }

        try {
            await createTask(newTask as any);
            setIsFormOpen(false);
            setNewTask({ roomId: '', taskType: 'CLEANING', priority: 'MEDIUM', description: '' });
        } catch (error) {
            console.error(error);
            setSubmitError("Failed to create task. Please try again.");
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'COMPLETED': return 'bg-green-100 text-green-800';
            case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800';
            case 'PENDING': return 'bg-yellow-100 text-yellow-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">Housekeeping</h1>
                        <p className="text-muted-foreground">Manage cleaning and maintenance tasks</p>
                    </div>
                    <Button onClick={() => setIsFormOpen(!isFormOpen)}>
                        <Plus className="mr-2 h-4 w-4" />
                        {isFormOpen ? 'Close Form' : 'New Task'}
                    </Button>
                </div>

                {/* Simple Inline Form */}
                {isFormOpen && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Create New Task</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleCreateTask} className="space-y-4">
                                {submitError && (
                                    <div className="bg-red-50 text-red-700 p-3 rounded-md flex items-center gap-2">
                                        <AlertTriangle className="h-4 w-4" />
                                        {submitError}
                                    </div>
                                )}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="roomId">Room</Label>
                                        <select
                                            id="roomId"
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                            value={newTask.roomId}
                                            onChange={(e) => setNewTask({ ...newTask, roomId: e.target.value })}
                                            required
                                        >
                                            <option value="">Select a room...</option>
                                            {rooms.map(room => (
                                                <option key={room.id} value={room.id}>
                                                    Room {room.roomNumber} ({room.status})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="taskType">Type</Label>
                                        <select
                                            id="taskType"
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                            value={newTask.taskType}
                                            onChange={(e) => setNewTask({ ...newTask, taskType: e.target.value })}
                                        >
                                            <option value="CLEANING">Cleaning</option>
                                            <option value="MAINTENANCE">Maintenance</option>
                                            <option value="INSPECTION">Inspection</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="priority">Priority</Label>
                                        <select
                                            id="priority"
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                            value={newTask.priority}
                                            onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                                        >
                                            <option value="LOW">Low</option>
                                            <option value="MEDIUM">Medium</option>
                                            <option value="HIGH">High</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="description">Description</Label>
                                        <Input
                                            id="description"
                                            value={newTask.description}
                                            onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                                            placeholder="Task details..."
                                        />
                                    </div>
                                </div>
                                <div className="flex justify-end">
                                    <Button type="submit">Create Task</Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Active Tasks</CardTitle>
                        <CardDescription>Current cleaning and maintenance queue</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {isLoading ? (
                            <div className="py-8 text-center text-muted-foreground">Loading tasks...</div>
                        ) : tasks.length === 0 ? (
                            <div className="py-8 text-center text-muted-foreground">No active tasks found.</div>
                        ) : (
                            <div className="space-y-4">
                                {tasks.map((task) => (
                                    <div key={task.id} className="flex items-center justify-between rounded-lg border p-4">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold">Room {task.room?.roomNumber || 'N/A'}</span>
                                                <span className="text-xs font-mono bg-secondary px-2 py-1 rounded">{task.type}</span>
                                                <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(task.status)}`}>
                                                    {task.status}
                                                </span>
                                            </div>
                                            <p className="text-sm text-muted-foreground">{task.notes || 'No description'}</p>
                                        </div>
                                        <div className="flex gap-2">
                                            {task.status !== 'COMPLETED' && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => updateTaskStatus(task.id, 'COMPLETED')}
                                                >
                                                    <CheckCircle className="mr-2 h-4 w-4" />
                                                    Complete
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}
