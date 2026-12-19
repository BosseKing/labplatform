import { useQuery } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { BarList, ColumnChart } from "@/components/Charts";
import { useLab } from "@/components/Layout";
import { Button, Empty, Field, FormActions, Input, Loading, Modal, PageHeader, Section, Select, cn } from "@/components/ui";
import { api } from "@/lib/api";
import { EXPENSE_CATEGORY, fmtDate, fmtMoney } from "@/lib/format";
import { useAction } from "@/lib/hooks";
import type { Expense, Funding } from "@/lib/types";
import { ExpenseForm } from "./ProjectDetail";

interface Summary {
  year: number;
  years: number[];
  income: number;
  spent: number;
  balance: number;
  by_category: { category: string; amount: number }[];
  by_month: { month: number; amount: number }[];
  fundings: Funding[];
  projects: { id: number; title: string; acronym: string; budget: number; spent: number; status: string }[];
}

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export default function Budget() {
  const { data: lab } = useLab();
  const cur = lab?.currency ?? "DT";
  const money = (v: number) => fmtMoney(v, cur);
  const [year, setYear] = useState(new Date().getFullYear());
  const [modal, setModal] = useState<"expense" | "funding" | null>(null);
  const { data: s, isLoading } = useQuery({
    queryKey: ["budget", "summary", year],
    queryFn: () => api.get<Summary>("/budget/summary", { params: { year } }).then((r) => r.data),
  });
  const { data: expenses } = useQuery({
    queryKey: ["budget", "expenses", year],
    queryFn: () => api.get<{ data: Expense[] }>("/budget/expenses", { params: { year } }).then((r) => r.data.data),
  });
  const delExpense = useAction((id: number) => api.delete(`/budget/expenses/${id}`), { invalidate: [["budget"], ["project"]], success: "Dépense supprimée." });
  const delFunding = useAction((id: number) => api.delete(`/budget/fundings/${id}`), { invalidate: [["budget"]], success: "Recette supprimée." });

  const consumed = s && s.income ? Math.round((s.spent / s.income) * 100) : 0;

  return (
    <>
      <PageHeader
        title="Budget"
        description="Recettes et dépenses du laboratoire, par année, par catégorie et par projet."
        actions={
          <>
            <Select className="w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Année">
              {(s?.years ?? [year]).map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
            <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setModal("funding")}>Recette</Button>
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModal("expense")}>Dépense</Button>
          </>
        }
      />
      {isLoading || !s ? (
        <Loading />
      ) : (
        <div className="space-y-6">
          <dl className="grid overflow-hidden rounded-md border border-line bg-white sm:grid-cols-3">
            <div className="px-5 py-4">
              <dt className="text-[13px] text-slate-450">Recettes {s.year}</dt>
              <dd className="mt-1 font-serif text-[30px] leading-none tabular">{money(s.income)}</dd>
            </div>
            <div className="border-t border-line px-5 py-4 sm:border-l sm:border-t-0">
              <dt className="text-[13px] text-slate-450">Dépenses</dt>
              <dd className="mt-1 font-serif text-[30px] leading-none tabular">{money(s.spent)}</dd>
              <dd className="mt-3">
                <div className="h-1.5 overflow-hidden rounded-full bg-ink/[0.08]"><div className={cn("h-full rounded-full", consumed > 90 ? "bg-brick" : "bg-pine")} style={{ width: `${Math.min(consumed, 100)}%` }} /></div>
                <p className="mt-1 text-[12px] text-slate-450 tabular">{consumed} % des recettes</p>
              </dd>
            </div>
            <div className="border-t border-line px-5 py-4 sm:border-l sm:border-t-0">
              <dt className="text-[13px] text-slate-450">Solde disponible</dt>
              <dd className={cn("mt-1 font-serif text-[30px] leading-none tabular", s.balance < 0 && "text-brick")}>{money(s.balance)}</dd>
            </div>
          </dl>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Section title="Dépenses par mois">
              <ColumnChart label={`Dépenses par mois en ${s.year}`} data={s.by_month.map((m) => ({ label: MONTHS[m.month - 1], value: m.amount }))} format={money} />
            </Section>
            <Section title="Dépenses par catégorie">
              {s.by_category.length ? (
                <BarList label="Dépenses par catégorie" data={s.by_category.map((c) => ({ label: EXPENSE_CATEGORY[c.category] ?? c.category, value: c.amount }))} format={money} />
              ) : <Empty title="Aucune dépense cette année" />}
            </Section>
          </div>

          <Section title="Budgets des projets">
            <table className="w-full text-[14px]">
              <thead>
                <tr className="border-b border-line text-left text-[13px] text-slate-450">
                  <th className="px-5 py-2 font-normal">Projet</th>
                  <th className="px-3 py-2 text-right font-normal">Alloué</th>
                  <th className="px-3 py-2 text-right font-normal">Dépensé</th>
                  <th className="w-[30%] px-5 py-2 font-normal">Consommation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {s.projects.map((p) => {
                  const pct = p.budget ? Math.round((p.spent / p.budget) * 100) : 0;
                  return (
                    <tr key={p.id}>
                      <td className="px-5 py-3"><Link to={`/projets/${p.id}`} className="hover:underline"><span className="font-semibold">{p.acronym}</span> <span className="text-slate-450">{p.title}</span></Link></td>
                      <td className="px-3 py-3 text-right tabular">{money(p.budget)}</td>
                      <td className="px-3 py-3 text-right tabular">{money(p.spent)}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/[0.08]"><div className={cn("h-full rounded-full", pct > 100 ? "bg-brick" : pct > 85 ? "bg-amber" : "bg-pine")} style={{ width: `${Math.min(pct, 100)}%` }} /></div>
                          <span className="w-10 text-right text-[13px] tabular text-slate-450">{pct} %</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Recettes">
              {s.fundings.length ? (
                <ul className="divide-y divide-line">
                  {s.fundings.map((f) => (
                    <li key={f.id} className="group flex items-center gap-3 px-5 py-3 text-[14px]">
                      <div className="min-w-0 flex-1"><p className="truncate">{f.source}</p><p className="text-[12px] text-slate-450">{fmtDate(f.received_on)}</p></div>
                      <span className="tabular">{money(f.amount)}</span>
                      <button type="button" aria-label="Supprimer" onClick={() => confirm("Supprimer cette recette ?") && delFunding.mutate(f.id)} className="rounded p-1 text-ink-muted opacity-0 hover:text-brick focus:opacity-100 group-hover:opacity-100"><Trash2 className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ul>
              ) : <Empty title="Aucune recette enregistrée" />}
            </Section>
            <Section title="Dernières dépenses">
              {expenses?.length ? (
                <ul className="max-h-[360px] divide-y divide-line overflow-y-auto">
                  {expenses.map((e) => (
                    <li key={e.id} className="group flex items-center gap-3 px-5 py-3 text-[14px]">
                      <div className="min-w-0 flex-1">
                        <p className="truncate">{e.label}</p>
                        <p className="text-[12px] text-slate-450">{fmtDate(e.date)} · {EXPENSE_CATEGORY[e.category]}{e.project && ` · ${e.project.acronym}`}</p>
                      </div>
                      <span className="tabular">{money(e.amount)}</span>
                      <button type="button" aria-label="Supprimer" onClick={() => confirm("Supprimer cette dépense ?") && delExpense.mutate(e.id)} className="rounded p-1 text-ink-muted opacity-0 hover:text-brick focus:opacity-100 group-hover:opacity-100"><Trash2 className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ul>
              ) : <Empty title="Aucune dépense" />}
            </Section>
          </div>
        </div>
      )}
      <Modal open={modal === "expense"} onClose={() => setModal(null)} title="Nouvelle dépense" description="Dépense générale du laboratoire. Les dépenses d'un projet s'ajoutent depuis sa page.">
        {modal === "expense" && <ExpenseForm onDone={() => setModal(null)} />}
      </Modal>
      <Modal open={modal === "funding"} onClose={() => setModal(null)} title="Nouvelle recette">
        {modal === "funding" && <FundingForm year={year} onDone={() => setModal(null)} />}
      </Modal>
    </>
  );
}

function FundingForm({ year, onDone }: { year: number; onDone: () => void }) {
  const [f, setF] = useState({ source: "", kind: "dotation", amount: "", year, received_on: new Date().toISOString().slice(0, 10), notes: "" });
  const save = useAction(() => api.post("/budget/fundings", { ...f, amount: Number(f.amount) }), { invalidate: [["budget"]], success: "Recette enregistrée.", onSuccess: onDone });
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(undefined); }} className="space-y-4">
      <Field label="Origine"><Input required placeholder="Dotation annuelle, convention, appel à projets…" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Type">
          <Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
            <option value="dotation">Dotation</option><option value="projet">Projet</option><option value="contrat">Contrat</option><option value="autre">Autre</option>
          </Select>
        </Field>
        <Field label="Montant"><Input required type="number" min={1} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="Reçue le"><Input type="date" value={f.received_on} onChange={(e) => setF({ ...f, received_on: e.target.value, year: Number(e.target.value.slice(0, 4)) || year })} /></Field>
      </div>
      <FormActions onCancel={onDone} submitLabel="Enregistrer la recette" loading={save.isPending} />
    </form>
  );
}
