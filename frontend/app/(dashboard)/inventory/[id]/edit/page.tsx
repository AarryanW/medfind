"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { ArrowLeft } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inventoryService } from "@/services";
import { getErrorMessage } from "@/services/api-client";

export default function EditInventoryPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const id = params.id as string;

  const { data: listData } = useQuery({
    queryKey: ["inventory-edit", id],
    queryFn: () => inventoryService.list({ page: 1, page_size: 1000 }),
  });

  const item = listData?.items.find((i) => i.id === id);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: {
      batch_number: "",
      manufacturing_date: "",
      expiry_date: "",
      quantity: 0,
      mrp: 0,
      gst: 0,
    },
  });

  useEffect(() => {
    if (item) {
      reset({
        batch_number: item.batch_number,
        manufacturing_date: item.manufacturing_date?.slice(0, 10) ?? "",
        expiry_date: item.expiry_date.slice(0, 10),
        quantity: item.quantity,
        mrp: item.mrp,
        gst: item.gst,
      });
    }
  }, [item, reset]);

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => inventoryService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      router.push("/inventory");
    },
  });

  if (!item) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div>
      <Header
        title={`Edit ${item.medicine_name}`}
        actions={
          <Button variant="outline" asChild>
            <Link href="/inventory"><ArrowLeft className="mr-2 h-4 w-4" /> Back</Link>
          </Button>
        }
      />
      <Card>
        <CardContent className="pt-6">
          <form
            onSubmit={handleSubmit(async (data) => {
              try {
                await updateMutation.mutateAsync(data);
              } catch (err) {
                alert(getErrorMessage(err));
              }
            })}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div className="space-y-2">
              <Label>Batch Number</Label>
              <Input {...register("batch_number")} />
            </div>
            <div className="space-y-2">
              <Label>Manufacturing Date</Label>
              <Input type="date" {...register("manufacturing_date")} />
            </div>
            <div className="space-y-2">
              <Label>Expiry Date</Label>
              <Input type="date" {...register("expiry_date")} />
            </div>
            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input type="number" {...register("quantity", { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label>MRP</Label>
              <Input type="number" step="0.01" {...register("mrp", { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label>GST (%)</Label>
              <Input type="number" step="0.01" {...register("gst", { valueAsNumber: true })} />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={isSubmitting || updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
