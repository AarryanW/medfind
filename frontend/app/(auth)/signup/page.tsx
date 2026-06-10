"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { authService, persistAuth } from "@/services";
import { getErrorMessage } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";

const signupSchema = z
  .object({
    owner_name: z.string().min(2, "Name is required"),
    email: z.string().email("Enter a valid email"),
    phone_number: z.string().min(10, "Valid phone number required"),
    password: z
      .string()
      .min(8, "Minimum 8 characters")
      .regex(/[A-Z]/, "Must contain uppercase letter")
      .regex(/[0-9]/, "Must contain a digit"),
    confirm_password: z.string(),
    shop_name: z.string().min(2, "Shop name is required"),
    drug_license_number: z.string().min(5, "License number is required"),
    gst_number: z.string().optional(),
    address: z.string().min(5, "Address is required"),
    city: z.string().min(2),
    state: z.string().min(2),
    pincode: z.string().length(6, "Pincode must be 6 digits"),
    latitude: z.coerce.number(),
    longitude: z.coerce.number(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

type SignupForm = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [error, setError] = useState("");

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: { latitude: 28.4595, longitude: 77.0266 },
  });

  const onSubmit = async (data: SignupForm) => {
    setError("");
    try {
      const response = await authService.signup(data);
      persistAuth(response);
      setAuth(response.access_token, response.user);
      router.push("/dashboard");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-2xl text-primary">Register Your Pharmacy</CardTitle>
          <CardDescription>Create your MedFind admin account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>Store Owner Name</Label>
              <Input {...register("owner_name")} />
              {errors.owner_name && <p className="text-sm text-destructive">{errors.owner_name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" {...register("email")} />
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <Input {...register("phone_number")} />
              {errors.phone_number && <p className="text-sm text-destructive">{errors.phone_number.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input type="password" {...register("password")} />
              {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Confirm Password</Label>
              <Input type="password" {...register("confirm_password")} />
              {errors.confirm_password && <p className="text-sm text-destructive">{errors.confirm_password.message}</p>}
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Shop Name</Label>
              <Input {...register("shop_name")} />
              {errors.shop_name && <p className="text-sm text-destructive">{errors.shop_name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Drug License Number</Label>
              <Input {...register("drug_license_number")} />
              {errors.drug_license_number && <p className="text-sm text-destructive">{errors.drug_license_number.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>GST Number</Label>
              <Input {...register("gst_number")} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Address</Label>
              <Input {...register("address")} />
              {errors.address && <p className="text-sm text-destructive">{errors.address.message}</p>}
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
              {errors.pincode && <p className="text-sm text-destructive">{errors.pincode.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Latitude</Label>
              <Input type="number" step="any" {...register("latitude")} />
            </div>
            <div className="space-y-2">
              <Label>Longitude</Label>
              <Input type="number" step="any" {...register("longitude")} />
            </div>
            {error && <p className="text-sm text-destructive sm:col-span-2">{error}</p>}
            <div className="sm:col-span-2">
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Creating account..." : "Create Account"}
              </Button>
            </div>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Already registered?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
