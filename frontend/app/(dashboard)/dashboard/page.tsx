"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  IndianRupee,
  Package,
  PackageX,
  ClipboardList,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dashboardService } from "@/services";
import { formatCurrency, formatDateTime } from "@/lib/utils";

const kpiConfig = [
  { key: "total_medicines", label: "Total Medicines", icon: Package, color: "text-blue-600" },
  { key: "medicines_in_stock", label: "In Stock", icon: TrendingUp, color: "text-emerald-600" },
  { key: "low_stock_medicines", label: "Low Stock", icon: AlertTriangle, color: "text-amber-600" },
  { key: "out_of_stock_medicines", label: "Out Of Stock", icon: PackageX, color: "text-red-600" },
  { key: "todays_requests", label: "Today's Requests", icon: ClipboardList, color: "text-purple-600" },
  { key: "pending_requests", label: "Pending Requests", icon: ClipboardList, color: "text-orange-600" },
  { key: "revenue_summary", label: "Revenue Summary", icon: IndianRupee, color: "text-green-600", currency: true },
  { key: "revenue_today", label: "Revenue Today", icon: IndianRupee, color: "text-teal-600", currency: true },
] as const;

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: dashboardService.getDashboard,
  });

  if (isLoading) {
    return <div className="flex h-64 items-center justify-center text-muted-foreground">Loading dashboard...</div>;
  }

  const stats = data?.stats;

  return (
    <div>
      <Header title="Dashboard" description="Overview of your pharmacy operations" />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiConfig.map((kpi) => {
          const { key, label, icon: Icon, color } = kpi;
          const isCurrency = "currency" in kpi && kpi.currency;
          const value = stats?.[key] ?? 0;
          return (
            <Card key={key}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
                <Icon className={`h-5 w-5 ${color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {isCurrency ? formatCurrency(value) : value}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.revenue_chart ?? []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Bar dataKey="revenue" fill="hsl(221.2 83.2% 53.3%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activities</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Action</TableHead>
                  <TableHead>By</TableHead>
                  <TableHead>Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data?.recent_activities ?? []).map((activity) => (
                  <TableRow key={activity.id}>
                    <TableCell className="font-medium">{activity.action}</TableCell>
                    <TableCell>{activity.performed_by}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDateTime(activity.created_at)}
                    </TableCell>
                  </TableRow>
                ))}
                {!data?.recent_activities?.length && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      No recent activities
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
