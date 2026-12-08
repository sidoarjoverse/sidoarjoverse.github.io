-- SidoarjoVerse: APARTEMEN (1 menara = lantai × unit, mis. 25 × 20 = 500 unit).
-- Jalankan SEKALI di Supabase > SQL Editor, SETELAH 03-rumah.sql. Aman dijalankan ulang.
-- Unit disimpan di tabel rumah_warga yang sama (1 warga = 1 rumah ATAU 1 unit), id unit: apt-<menara>-<lantai 2 digit>-<nomor 2 digit>
-- contoh: menara "apt-A", lantai 12, unit 5 → "apt-A-12-05". Meninggalkan unit memakai tinggalkan_rumah yang sudah ada.

create index if not exists rumah_warga_id_pola on public.rumah_warga (rumah_id text_pattern_ops);

create or replace function public.tempati_unit(p_kode text, p_pin text, p_unit text) returns json
language plpgsql security definer set search_path = public as $$
declare w public.warga; m text[]; ada boolean; pemilik uuid;
begin
  select * into w from public.warga where kode = upper(trim(p_kode));
  if not found or w.pin <> upper(trim(p_pin)) then raise exception 'KTP tidak dikenali. Tempati unit dari HP tempat KTP-mu dibuat.'; end if;
  m := regexp_match(coalesce(p_unit, ''), '^(apt-[A-Za-z0-9]{1,8})-([0-9]{2})-([0-9]{2})$');
  if m is null then raise exception 'Nomor unit tidak valid.'; end if;
  select exists (
    select 1 from public.kota k, jsonb_array_elements(coalesce(k.data->'bangunan', '[]'::jsonb)) b
    where b->>'id' = m[1] and b->>'tipe' = 'apartemen' and coalesce(b->>'status', '') = 'selesai'
      and m[2]::int between 1 and coalesce(nullif(b->>'lantai', '')::int, 25)
      and m[3]::int between 1 and coalesce(nullif(b->>'unit', '')::int, 20)
  ) into ada;
  if not ada then raise exception 'Unit ini tidak bisa ditempati.'; end if;
  select warga_id into pemilik from public.rumah_warga where rumah_id = p_unit for update;
  if found and pemilik <> w.id then raise exception 'Unit ini sudah ditempati warga lain.'; end if;
  if found then return json_build_object('ok', true, 'rumah', p_unit); end if;
  delete from public.rumah_warga where warga_id = w.id;            -- pindah (dari rumah / unit lain)
  insert into public.rumah_warga (rumah_id, warga_id) values (p_unit, w.id);
  return json_build_object('ok', true, 'rumah', p_unit);
exception when unique_violation then
  raise exception 'Unit ini baru saja ditempati warga lain.';
end $$;

revoke execute on function public.tempati_unit from public;
grant execute on function public.tempati_unit to anon, authenticated;
