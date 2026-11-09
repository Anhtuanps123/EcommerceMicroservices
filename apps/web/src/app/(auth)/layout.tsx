// Khung chung màn auth (Figma: card 420 giữa trang; mobile full width)
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-center pt-2 pb-6 md:py-12 lg:pt-10 lg:pb-8">
      <section className="flex w-full flex-col gap-4 rounded-md bg-surface px-5 py-6 shadow-card md:w-105 md:p-8">{children}</section>
    </div>
  );
}
