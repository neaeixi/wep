import type { Metadata } from "next";
import { Suspense } from "react";
import ForgotPasswordForm from "@/components/ForgotPasswordForm";

export const metadata: Metadata = { title: "نسيت كلمة السر" };

export default function ForgotPasswordPage() {
  // useSearchParams يحتاج Suspense عند البناء
  return (
    <Suspense>
      <ForgotPasswordForm />
    </Suspense>
  );
}
