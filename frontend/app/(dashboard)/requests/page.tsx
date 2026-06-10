"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Badge } from "@/components/ui/badge";
import { getStatusBadgeVariant } from "@/lib/badge-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requestsService } from "@/services";
import { formatDateTime } from "@/lib/utils";

export default function RequestsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["requests", search, status, page],
    queryFn: () =>
      requestsService.list({
        search: search || undefined,
        status: status === "all" ? undefined : status,
        page,
        page_size: 20,
      }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => requestsService.update(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["requests"] }),
  });

  const totalPages = data ? Math.ceil(data.total / data.page_size) : 1;

  return (
    <div>
      <Header title="Customer Requests" description="Manage medicine requests from customers" />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search customer or medicine..."
            className="pl-9"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="Pending">Pending</SelectItem>
            <SelectItem value="Accepted">Accepted</SelectItem>
            <SelectItem value="Rejected">Rejected</SelectItem>
            <SelectItem value="Fulfilled">Fulfilled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-xl border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Medicine</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead>Qty</TableHead>
              <TableHead>Prescription</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={9} className="text-center">Loading...</TableCell></TableRow>
            ) : data?.items.map((req) => (
              <TableRow key={req.id}>
                <TableCell>
                  <div className="font-medium">{req.customer_name}</div>
                  <div className="text-xs text-muted-foreground truncate max-w-[150px]">{req.address}</div>
                </TableCell>
                <TableCell>{req.phone_number}</TableCell>
                <TableCell>{req.medicine_name}</TableCell>
                <TableCell>{req.brand ?? "—"}</TableCell>
                <TableCell>{req.quantity}</TableCell>
                <TableCell>
                  {req.prescription_image_url ? (
                    <a
                      href={req.prescription_image_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                    >
                      View <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : "—"}
                </TableCell>
                <TableCell>
                  <Badge variant={getStatusBadgeVariant(req.status)}>{req.status}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{formatDateTime(req.created_at)}</TableCell>
                <TableCell>
                  {req.status === "Pending" && (
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateMutation.mutate({ id: req.id, status: "Accepted" })}
                      >
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => updateMutation.mutate({ id: req.id, status: "Rejected" })}
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                  {req.status === "Accepted" && (
                    <Button
                      size="sm"
                      onClick={() => updateMutation.mutate({ id: req.id, status: "Fulfilled" })}
                    >
                      Fulfill
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && !data?.items.length && (
              <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground">No requests found</TableCell></TableRow>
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
