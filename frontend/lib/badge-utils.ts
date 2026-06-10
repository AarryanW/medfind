export type StatusBadgeVariant = "default" | "secondary" | "destructive" | "outline";

export function getStatusBadgeVariant(status: string): StatusBadgeVariant {
  switch (status) {
    case "In Stock":
    case "Paid":
    case "Fulfilled":
    case "Accepted":
    case "Added":
    case "Returned":
      return "default";
    case "Low Stock":
    case "Pending":
    case "Updated":
    case "Sold":
      return "secondary";
    case "Out Of Stock":
    case "Cancelled":
    case "Rejected":
    case "Expired":
    case "Deleted":
      return "destructive";
    default:
      return "outline";
  }
}
