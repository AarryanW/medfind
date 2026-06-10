"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { inventoryService } from "@/services";

export default function MedicinesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["medicines-catalog"],
    queryFn: () => inventoryService.list({ page: 1, page_size: 100 }),
  });

  const uniqueMedicines = (data?.items ?? []).reduce(
    (acc, item) => {
      if (!acc.find((m) => m.medicine_id === item.medicine_id)) {
        acc.push(item);
      }
      return acc;
    },
    [] as NonNullable<typeof data>["items"]
  );

  return (
    <div>
      <Header
        title="Medicines"
        description="Catalog of medicines in your pharmacy"
        actions={
          <Button asChild>
            <Link href="/inventory/add"><Plus className="mr-2 h-4 w-4" /> Add Medicine</Link>
          </Button>
        }
      />

      {isLoading ? (
        <div className="text-center text-muted-foreground">Loading...</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {uniqueMedicines?.map((med) => (
            <Card key={med.medicine_id}>
              <CardContent className="pt-6">
                <h3 className="font-semibold">{med.medicine_name}</h3>
                <p className="text-sm text-muted-foreground">{med.generic_name}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {med.brand_name && <span>Brand: {med.brand_name}</span>}
                  {med.strength && <span>• {med.strength}</span>}
                  {med.manufacturer && <span>• {med.manufacturer}</span>}
                </div>
              </CardContent>
            </Card>
          ))}
          {!uniqueMedicines?.length && (
            <p className="col-span-full text-center text-muted-foreground">No medicines in catalog yet</p>
          )}
        </div>
      )}
    </div>
  );
}
