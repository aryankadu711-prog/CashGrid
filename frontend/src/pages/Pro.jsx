import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageTop } from '../components/Page.jsx';
import { ProCheckout } from '../components/ProCheckout.jsx';
import { ProFeatures } from '../components/ProFeatures.jsx';
import { ProPlan } from '../components/ProPlan.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

export function Pro() {
  usePageTitle('CashGrid Pro');
  const { updateUser } = useAuth();
  const { status, data: pro, refresh, reload } = useApi('/pro');
  const [message, setMessage] = useState(useLocation().state?.message ?? ''); // the practice checkout sends one

  // The rest of the site looks at user.isPro, so keep it the same as the newest answer.
  useEffect(() => {
    if (pro) updateUser({ isPro: pro.isPro });
  }, [pro, updateUser]);

  // Somebody who paid on Razorpay's own page comes back to this tab.
  useEffect(() => {
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [refresh]);

  function handleChange(text) {
    setMessage(text);
    refresh();
  }

  // Someone in the free week, or who cancelled, can buy a plan too.
  const canBuy = pro && (!pro.subscription || pro.subscription.willCancel);

  return (
    <>
      <PageTop>
        <h1 className="text-5xl sm:text-6xl">CashGrid <span className="text-gold">Pro</span></h1>
        <p className="mt-2 max-w-xl text-muted">Sharper tools for your practice: price alerts, your overall report and more.</p>
      </PageTop>

      <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 sm:px-8 lg:grid-cols-[1fr_27rem] lg:gap-14">
        <section aria-labelledby="features-heading" className="order-last lg:order-first lg:pt-4">
          <h2 id="features-heading" className="sr-only">What you get</h2>
          <ProFeatures />
        </section>

        <div className="space-y-4">
          <p role="status" className={message ? 'rounded-xl bg-up-soft px-4 py-3 font-medium text-up' : 'sr-only'}>{message}</p>
          {status !== 'ready' && (
            <div className="rounded-2xl border border-line bg-card">
              <LoadStatus status={status} what="plans" onRetry={reload} />
            </div>
          )}
          {status === 'ready' && pro.isPro && <ProPlan pro={pro} onChange={handleChange} />}
          {status === 'ready' && canBuy && <ProCheckout pro={pro} onChange={handleChange} />}
        </div>
      </div>
    </>
  );
}
