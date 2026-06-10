"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { pharmacyService } from "@/services";
import { getErrorMessage } from "@/services/api-client";

export default function ProfilePage() {
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["pharmacy-profile"],
    queryFn: pharmacyService.getProfile,
  });

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: {
      name: "",
      owner_name: "",
      phone: "",
      email: "",
      gst_number: "",
      address: "",
      city: "",
      state: "",
      pincode: "",
      latitude: 0,
      longitude: 0,
      working_hours: "",
    },
  });

  useEffect(() => {
    if (profile) {
      reset({
        name: profile.name,
        owner_name: profile.owner_name,
        phone: profile.phone,
        email: profile.email,
        gst_number: profile.gst_number ?? "",
        address: profile.address,
        city: profile.city,
        state: profile.state,
        pincode: profile.pincode,
        latitude: profile.latitude,
        longitude: profile.longitude,
        working_hours: profile.working_hours ?? "",
      });
    }
  }, [profile, reset]);

  const updateMutation = useMutation({
    mutationFn: pharmacyService.updateProfile,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["pharmacy-profile"] }),
  });

  if (isLoading) return <div className="p-8 text-center">Loading profile...</div>;

  return (
    <div>
      <Header title="Pharmacy Profile" description="View and edit your pharmacy details" />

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
              <Label>Shop Name</Label>
              <Input {...register("name")} />
            </div>
            <div className="space-y-2">
              <Label>Owner Name</Label>
              <Input {...register("owner_name")} />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input {...register("phone")} />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" {...register("email")} />
            </div>
            <div className="space-y-2">
              <Label>Drug License</Label>
              <Input value={profile?.license_number ?? ""} disabled />
            </div>
            <div className="space-y-2">
              <Label>GST Number</Label>
              <Input {...register("gst_number")} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Address</Label>
              <Textarea {...register("address")} />
            </div>
            <div className="space-y-2">
              <Label>City</Label>
              <Input {...register("city")} />
            </div>
            <div className="space-y-2">
              <Label>State</Label>
              <Input {...register("state")} />
            </div>
            <div className="space-y-2">
              <Label>Pincode</Label>
              <Input {...register("pincode")} />
            </div>
            <div className="space-y-2">
              <Label>Working Hours</Label>
              <Input {...register("working_hours")} placeholder="9:00 AM - 10:00 PM" />
            </div>
            <div className="space-y-2">
              <Label>Latitude</Label>
              <Input type="number" step="any" {...register("latitude", { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label>Longitude</Label>
              <Input type="number" step="any" {...register("longitude", { valueAsNumber: true })} />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={isSubmitting || updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save Profile"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
