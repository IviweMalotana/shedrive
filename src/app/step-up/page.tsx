import { requireUser } from "@/server/auth/guard";
import StepUpForm from "./StepUpForm";

export const metadata = { title: "Confirm your identity" };

export default async function StepUpPage() {
  await requireUser("/step-up");
  return <StepUpForm />;
}
