'use client';

import { useEffect } from 'react';
import { SessionProvider, useSession } from 'next-auth/react';
import posthog from 'posthog-js';

function PostHogIdentity() {
  const { data: session } = useSession();
  const user = session?.user;

  useEffect(() => {
    if (
      !user?.id ||
      !process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN ||
      !process.env.NEXT_PUBLIC_POSTHOG_HOST
    ) {
      return;
    }

    const personProperties = {};
    if (user.email) personProperties.email = user.email;
    if (user.name) personProperties.name = user.name;

    posthog.identify(user.id, personProperties);
  }, [user?.email, user?.id, user?.name]);

  return null;
}

export default function Providers({ children }) {
  return (
    <SessionProvider>
      <PostHogIdentity />
      {children}
    </SessionProvider>
  );
}
