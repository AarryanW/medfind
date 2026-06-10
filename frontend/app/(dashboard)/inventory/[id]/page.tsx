"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Badge } from "@/components/ui/badge";
import { getStatusBadgeVariant } from "@/lib/badge-utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { inventoryService } from "@/services";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";

export default function InventoryDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const { data: listData, isLoading } = useQuery({
    queryKey: ["inventory-detail", id],
    queryFn: () => inventoryService.list({ page: 1, page_size: 1000 }),
  });

  const item = listData?.items.find((i) => i.id === id);

  if (isLoading) return <div className="p-8 text-center">Loading...</div>;
  if (!item) return <div className="p-8 text-center">Item not found</div>;

  return (
    <div>
      <Header
        title={item.medicine_name}
        description="Inventory item details"
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/inventory"><ArrowLeft className="mr-2 h-4 w-4" /> Back</Link>
            </Button>
            <Button asChild>
              <Link href={`/inventory/${id}/edit`}>Edit</Link>
            </Button>
          </>
        }
      />

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{item.medicine_name}</CardTitle>
            <Badge variant={getStatusBadgeVariant(item.status)}>{item.status}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Generic Name", item.generic_name],
              ["Brand", item.brand_name],
              ["Manufacturer", item.manufacturer],
              ["Strength", item.strength],
              ["Batch Number", item.batch_number],
              ["Date Added", formatDate(item.date_added)],
              ["Manufacturing Date", item.manufacturing_date ? formatDate(item.manufacturing_date) : "—"],
              ["Expiry Date", formatDate(item.expiry_date)],
              ["Quantity", item.quantity],
              ["MRP", formatCurrency(item.mrp)],
              ["GST", `${item.gst}%`],
              ["In Stock", item.in_stock ? "Yes" : "No"],
              ["Updated At", formatDateTime(item.updated_at)],
            ].map(([label, value]) => (
              <div key={label as string}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="font-medium">{value ?? "—"}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
