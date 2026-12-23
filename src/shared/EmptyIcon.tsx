import { CircleCheck, MailIn, Search } from "./icons";

export function EmptyIcon({ title }: { title: string }) {
  const Icon = /\bmatch/i.test(title) ? Search : /caught up/i.test(title) ? CircleCheck : MailIn;
  return <Icon aria-hidden />;
}
