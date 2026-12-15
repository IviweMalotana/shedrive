import { requireUser } from "@/server/auth/guard";
import SellForm from "./SellForm";

export const metadata = { title: "sell your car" };

export default async function SellPage() {
  await requireUser("/sell");
  return <SellForm />;
}
