import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";

export const metadata: Metadata = { title: "دخول" };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
