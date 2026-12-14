import { useState,useEffect } from "react";
import { api } from "../lib/api";
import { getAuthToken,setAuthToken } from "../lib/storage";

type Plan = { username:string; remaining:number; pro:boolean; until:string; cancelling:boolean };
const button="rounded-xl bg-accent px-4 py-2 font-semibold text-white hover:bg-violet-500 disabled:opacity-50";
const field="w-full rounded-xl bg-ink border border-white/10 px-3 py-2 text-fog";

export function Account() {
  const [plan,setPlan]=useState<Plan|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [signup,setSignup]=useState(false);

  async function act(action:string, body={}) {
    setBusy(true);
    setError("");
    try {
      if (action==="logout") {
        await api(action,{});
        await setAuthToken(null);
        setPlan(null);
        return;
      }
      if (action==="login" || action==="register") {
        const result=await api(action,body);
        await setAuthToken(result.token);
      }
      if (action==="billing/checkout") {
        const {url}=await api(action,{});
        if (new URL(url).protocol !== "https:") throw Error("Invalid checkout URL");
        await chrome.tabs.create({url});
        return;
      }
      if (action==="billing/cancel") await api(action,{});
      if (await getAuthToken()) setPlan(await api("account"));
    } catch(e) {
      setError(e instanceof Error ? e.message : "Connection failed");
      if (action==="account") setPlan(null);
    } finally { setBusy(false); }
  }
  useEffect(()=>{
    const refresh=()=>void act("account");
    refresh();
    window.addEventListener("focus",refresh);
    return ()=>window.removeEventListener("focus",refresh);
  },[]);
  return <div className="space-y-3 text-sm">
    {plan ? <>
      <div className="flex items-center justify-between">
        <strong>{plan.username} &middot; {plan.pro ? "Pro" : "Free"}</strong>
        <button disabled={busy} onClick={()=>act("logout")}>Sign out</button>
      </div>
      {plan.pro ? <>
        <p>{plan.cancelling ? "Access ends" : "Paid through"} {new Date(plan.until).toLocaleDateString()}</p>
        {!plan.cancelling && <button disabled={busy} onClick={()=>confirm("Stop renewal after this month?") && act("billing/cancel")}>Cancel renewal</button>}
      </> : <>
        <p>{plan.remaining} of 5 free texts left today &middot; Resets at midnight IST</p>
        <progress className="w-full accent-violet-500" max="5" value={plan.remaining} />
        <p className="text-xs text-muted">Three suggestions count as one text. Regenerating or changing mode uses another. Pro removes the daily cap and renews monthly until cancelled.</p>
        <button className={button} disabled={busy} onClick={()=>act("billing/checkout")}>Upgrade to Pro &middot; &#8377;99/month</button>
      </>}
      <button className="ml-3 text-muted" disabled={busy} onClick={()=>act("account")}>Refresh</button>
    </> : <form className="space-y-3" onSubmit={event=>{
        event.preventDefault();
        void act(signup?"register":"login",Object.fromEntries(new FormData(event.currentTarget)));
      }}>
      <p>5 free texts daily. Pro costs &#8377;99/month.</p>
      <input required name="username" className={field} autoComplete="username" placeholder="Username" pattern="[a-zA-Z0-9_.\-]{3,40}" title="3-40 letters, digits, dots, underscores or hyphens" />
      <input required name="password" className={field} autoComplete={signup?"new-password":"current-password"} placeholder="Password (10+ characters)" type="password" minLength={10} maxLength={128}/>
      <button className={button} disabled={busy}>{signup?"Create account":"Sign in"}</button>
      <button className="ml-3" type="button" onClick={()=>{setSignup(!signup);setError("")}}>{signup?"Sign in instead":"Create free account"}</button>
    </form>}
    {error && <p role="alert" className="text-red-300">{error}</p>}
  </div>;
}
