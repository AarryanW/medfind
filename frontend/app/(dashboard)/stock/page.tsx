"use client";

import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Badge } from "@/components/ui/badge";
import { getStatusBadgeVariant } from "@/lib/badge-utils";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { stockService } from "@/services";
import { formatDateTime } from "@/lib/utils";

export default function StockPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["stock"],
    queryFn: stockService.list,
  });

  return (
    <div>
      <Header title="Stock" description="Current stock levels with availability and thresholds" />

      <div className="rounded-xl border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Medicine</TableHead>
              <TableHead>Current Qty</TableHead>
              <TableHead>Available</TableHead>
              <TableHead>Reserved</TableHead>
              <TableHead>Low Stock Threshold</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center">Loading...</TableCell></TableRow>
            ) : data?.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.medicine_name}</TableCell>
                <TableCell>{item.current_quantity}</TableCell>
                <TableCell>{item.available_quantity}</TableCell>
                <TableCell>{item.reserved_quantity}</TableCell>
                <TableCell>{item.low_stock_threshold}</TableCell>
                <TableCell>
                  <Badge variant={getStatusBadgeVariant(item.status)}>{item.status}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{formatDateTime(item.updated_at)}</TableCell>
              </TableRow>
            ))}
            {!isLoading && !data?.length && (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">No stock records</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="mt-4 flex gap-4 text-sm">
        <Card><CardContent className="flex items-center gap-2 p-3"><Badge variant="default">Green</Badge> In Stock</CardContent></Card>
        <Card><CardContent className="flex items-center gap-2 p-3"><Badge variant="secondary">Yellow</Badge> Low Stock</CardContent></Card>
        <Card><CardContent className="flex items-center gap-2 p-3"><Badge variant="destructive">Red</Badge> Out Of Stock</CardContent></Card>
      </div>
    </div>
  );
}
