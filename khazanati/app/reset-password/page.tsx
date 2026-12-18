import type { Metadata } from "next";
import ResetPasswordForm from "@/components/ResetPasswordForm";

export const metadata: Metadata = { title: "كلمة سر جديدة" };

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
