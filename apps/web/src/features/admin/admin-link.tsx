/** Everyone sees this. Cloudflare asks for the sign-in, which needs a full page load. */
export const AdminLink = () => (
  <nav aria-label="Admin" className="fixed right-4 bottom-4 z-50">
    <a
      href="/admin"
      rel="nofollow"
      className="inline-flex min-h-11 items-center rounded-full border border-onion bg-ivory px-5 font-medium text-plum text-sm shadow-lg"
    >
      View admin
    </a>
  </nav>
);
