// Khung chung màn auth (Figma: card 420 giữa trang)
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-center pt-10 pb-8">
      <section className="flex w-105 flex-col gap-4 rounded-md bg-surface p-8 shadow-card">{children}</section>
    </div>
  );
}
