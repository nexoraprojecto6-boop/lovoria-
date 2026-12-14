const WHATSAPP = '244976289984';

/** Perfil do desenvolvedor, no fim da página. */
export function DeveloperProfile() {
  return (
    <div className="border-t border-rose-soft/40 bg-white/70 py-8">
      <div className="container-page flex flex-col items-center gap-4 text-center sm:flex-row sm:justify-center sm:gap-6 sm:text-left">
        <img src="/developer.jpg" alt="Kelvin da Silva" width={88} height={88} className="h-[88px] w-[88px] rounded-full border-4 border-white object-cover object-top shadow-lift ring-2 ring-rose-soft" />
        <div>
          <p className="text-xs uppercase tracking-widest text-ink-soft">Desenvolvedor</p>
          <p className="font-display text-xl">Kelvin da Silva</p>
          <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer noopener" className="mt-1 inline-flex items-center gap-2 text-sm font-medium text-rose-deep hover:underline">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.44 15.06L2 22l5.07-1.33A9.9 9.9 0 1 0 12.04 2zm0 1.8a8.1 8.1 0 1 1-4.13 15.07l-.3-.18-3 .79.8-2.93-.2-.31A8.1 8.1 0 0 1 12.04 3.8zm-3.1 3.9c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.07 3.3 5.1 4.5 2.52 1 3.03.8 3.58.75.55-.05 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.43-.07-.12-.27-.2-.57-.35-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.78-1.67-2.08-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57z" /></svg>
            WhatsApp 976 289 984
          </a>
        </div>
      </div>
    </div>
  );
}
