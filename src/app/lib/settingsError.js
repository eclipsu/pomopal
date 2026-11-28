import { toast } from "@/lib/toast";

export default function Error(message) {
  toast.error(message);
}
