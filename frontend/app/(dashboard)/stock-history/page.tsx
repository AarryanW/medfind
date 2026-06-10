"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Header } from "@/components/layout/header";
import { Badge } from "@/components/ui/badge";
import { getStatusBadgeVariant } from "@/lib/badge-utils";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { stockService } from "@/services";
import { formatDateTime } from "@/lib/utils";


export default function StockHistoryPage() {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["stock-history", page],
    queryFn: () => stockService.history({ page, page_size: 20 }),
  });

  const totalPages = data ? Math.ceil(data.total / data.page_size) : 1;

  return (
    <div>
      <Header title="Stock History" description="Track every inventory change event" />

      <div className="rounded-xl border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Medicine</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Previous</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead>Difference</TableHead>
              <TableHead>Updated By</TableHead>
              <TableHead>Timestamp</TableHead>
              <TableHead>Remarks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={8} className="text-center">Loading...</TableCell></TableRow>
            ) : data?.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.medicine_name}</TableCell>
                <TableCell>
                  <Badge variant={getStatusBadgeVariant(item.action_type)}>{item.action_type}</Badge>
                </TableCell>
                <TableCell>{item.previous_quantity}</TableCell>
                <TableCell>{item.updated_quantity}</TableCell>
                <TableCell className={item.difference >= 0 ? "text-emerald-600" : "text-red-600"}>
                  {item.difference >= 0 ? "+" : ""}{item.difference}
                </TableCell>
                <TableCell>{item.updated_by}</TableCell>
                <TableCell className="text-muted-foreground">{formatDateTime(item.created_at)}</TableCell>
                <TableCell className="text-muted-foreground">{item.remarks ?? "—"}</TableCell>
              </TableRow>
            ))}
            {!isLoading && !data?.items.length && (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">No history records</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
