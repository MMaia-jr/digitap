'use client';
import {useLinkStatus} from 'next/link';

/** Feedback even while the first response (and its loading boundary) is pending. */
export function NavigationProgress(){
 const {pending}=useLinkStatus();
 return pending?<span role="status" aria-live="polite"> · Carregando conteúdo…</span>:null;
}
