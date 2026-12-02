'use client';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { AppShell } from '../../../../components/AppShell';
import { Guard } from '../../../../components/Guard';
import { useApi, useAuth } from '../../../../contexts/AuthContext';

type Client = { tenantId: string; name: string; status: string; paymentReference: string | null };
function ClientAccess({client, update}: {client: Client; update: (client: Client, reference?: string) => Promise<void>}) {
  const [reference, setReference] = useState(client.paymentReference || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault();setBusy(true);setError('');
    try { await update(client, reference.trim()); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const revoke = async () => {
    if (!confirm(`¿Bloquear el mapa mental de ${client.name}? Sus documentos se conservarán.`)) return;
    setBusy(true);setError('');
    try {await update(client);} catch (e) {setError((e as Error).message);} finally {setBusy(false);}
  };
  return <article className="card space-y-3 p-5"><h2 className="text-lg font-semibold">{client.name}</h2><p>{client.status === 'INCLUDED' ? 'Incluido · Activo' : client.status === 'PAID' ? 'Pago confirmado · Activo' : 'Opción de pago · Bloqueado'}</p>
    {client.status === 'INCLUDED' ? null : client.status === 'PAID' ? <><p>Referencia del pago: {client.paymentReference}</p><button className="btn-secondary" disabled={busy} onClick={() => void revoke()}>Bloquear acceso</button></> : <form onSubmit={event => void submit(event)} className="space-y-3"><label className="block">Referencia del pago recibido<input className="input mt-1 w-full" required minLength={3} maxLength={180} value={reference} onChange={event => setReference(event.target.value)} /></label><button className="btn-primary" disabled={busy || reference.trim().length < 3}>Confirmar pago recibido y activar</button></form>}
    {error ? <p role="alert">{error}</p> : null}
  </article>;
}
function AccessAdministration() {
  const {token, user} = useAuth(), api = useApi(token);
  const [clients, setClients] = useState<Client[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => { const result = await api<{clients: Client[]}>('/editorial/administration'); setClients(result.clients); }, [api]);
  useEffect(() => { let active = true;void api<{clients: Client[]}>('/editorial/administration').then(result => {if (active) setClients(result.clients);}).catch(e => {if (active) setError((e as Error).message);});return () => {active=false;}; }, [api, user?.tenantId]);
  const update = async (client: Client, paymentReference?: string) => { await api(`/editorial/administration/${encodeURIComponent(client.tenantId)}`, {method:'POST', body:JSON.stringify(paymentReference ? {status:'PAID', paymentReference} : {status:'REVOKED'})}); await load(); };
  return <section className="space-y-5"><Link href="/admin/mindmap">Mapa mental</Link><h1 className="text-2xl font-semibold">Accesos al mapa mental</h1><p>Los clientes conservan la opción visible. Activa el acceso únicamente después de recibir el pago y registrar su referencia. Este formulario no cobra al cliente.</p>{error ? <p role="alert">{error}</p> : clients ? <div className="grid gap-4 md:grid-cols-2">{clients.map(client => <ClientAccess key={client.tenantId} client={client} update={update}/>)}</div> : <p role="status">Cargando accesos…</p>}</section>;
}
export default function Page() {const {token,user}=useAuth();return <Guard><AppShell><AccessAdministration key={`${user?.tenantId}:${token}`}/></AppShell></Guard>;}
