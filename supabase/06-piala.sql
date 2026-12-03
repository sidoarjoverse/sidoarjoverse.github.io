-- PIALA DELTA SIDOARJOVERSE: lomba bal-balan antar kecamatan (adu penalti nang GOR Delta). Jalankan SEKALI di Supabase → SQL Editor.
-- Warga nendang penalti nganggo KTP + PIN: 5 tendangan saben dino (WIB), mung pas kecamatane lagi tanding.
-- Gol / ditepis / meleset diundi nang SERVER (ora iso dicurangi teko HP). Sing menang: persentase gol paling dhuwur.

create table if not exists public.piala_tanding (
  id int primary key,
  babak text not null,                 -- 'Kualifikasi', '16 Besar', '8 Besar', 'Semifinal', 'Final'
  nomor int not null,
  tim_a text, tim_b text,              -- jeneng kecamatan (kosong = diisi pemenang tandingan sumber)
  sumber_a int, sumber_b int,          -- id tandingan sakdurunge
  mulai timestamptz not null,
  selesai timestamptz not null
);
create table if not exists public.piala_tendang (
  id bigserial primary key,
  warga_id uuid not null references public.warga(id) on delete cascade,
  kecamatan text not null,
  tanding_id int not null references public.piala_tanding(id) on delete cascade,
  arah int not null,
  gol boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists piala_tendang_tim on public.piala_tendang (tanding_id, kecamatan);
create index if not exists piala_tendang_warga on public.piala_tendang (warga_id, created_at);

alter table public.piala_tanding enable row level security;
alter table public.piala_tendang enable row level security;
drop policy if exists "piala dibaca" on public.piala_tanding;
create policy "piala dibaca" on public.piala_tanding for select using (true);
-- piala_tendang ora iso diwoco/ditulis langsung: mung lewat fungsi & view nang ngisor
revoke insert, update, delete on public.piala_tendang from anon, authenticated;

-- skor siji tim nang siji tandingan
create or replace function public.piala_skor(p_id int, p_tim text, out penendang int, out gol int, out tendangan int)
language sql stable security definer set search_path = public as $$
  select count(distinct warga_id)::int, (count(*) filter (where gol))::int, count(*)::int
  from public.piala_tendang where tanding_id = p_id and kecamatan = p_tim;
$$;

-- peserta tandingan (tim sing wis ditentokno utowo pemenang tandingan sakdurunge)
create or replace function public.piala_peserta(p_id int, out a text, out b text)
language plpgsql stable security definer set search_path = public as $$
declare t public.piala_tanding;
begin
  select * into t from public.piala_tanding where id = p_id;
  a := coalesce(t.tim_a, case when t.sumber_a is not null then public.piala_pemenang(t.sumber_a) end);
  b := coalesce(t.tim_b, case when t.sumber_b is not null then public.piala_pemenang(t.sumber_b) end);
end $$;

-- pemenang (null lek durung mari): persentase gol paling dhuwur → luwih akeh tendangan → tim A
create or replace function public.piala_pemenang(p_id int) returns text
language plpgsql stable security definer set search_path = public as $$
declare t public.piala_tanding; a text; b text; sa record; sb record; ra numeric; rb numeric;
begin
  select * into t from public.piala_tanding where id = p_id;
  if not found or now() < t.selesai then return null; end if;
  select * into a, b from public.piala_peserta(p_id);
  if a is null or b is null then return coalesce(a, b); end if;
  select * into sa from public.piala_skor(p_id, a);
  select * into sb from public.piala_skor(p_id, b);
  ra := case when sa.tendangan > 0 then sa.gol::numeric / sa.tendangan else -1 end;
  rb := case when sb.tendangan > 0 then sb.gol::numeric / sb.tendangan else -1 end;
  if ra > rb then return a; elsif rb > ra then return b; end if;
  if sb.tendangan > sa.tendangan then return b; end if;
  return a;
end $$;

create or replace view public.piala_bagan as
  select t.id, t.babak, t.nomor, t.mulai, t.selesai, p.a as tim_a, p.b as tim_b,
         sa.penendang as pen_a, sa.gol as gol_a, sa.tendangan as tend_a,
         sb.penendang as pen_b, sb.gol as gol_b, sb.tendangan as tend_b,
         public.piala_pemenang(t.id) as menang
  from public.piala_tanding t
  cross join lateral public.piala_peserta(t.id) p
  left join lateral public.piala_skor(t.id, p.a) sa on true
  left join lateral public.piala_skor(t.id, p.b) sb on true;
grant select on public.piala_bagan to anon, authenticated;

-- NENDANG: arah 0..5 = [kiwa-dhuwur, tengah-dhuwur, tengen-dhuwur, kiwa-ngisor, tengah-ngisor, tengen-ngisor]
create or replace function public.piala_nendang(p_kode text, p_pin text, p_arah int) returns json
language plpgsql security definer set search_path = public as $$
declare w public.warga; t record; n int; kiper int; meleset boolean := false; gol boolean;
        dino date := (now() at time zone 'Asia/Jakarta')::date;
begin
  select * into w from public.warga where kode = upper(trim(p_kode));
  if not found or w.pin <> upper(trim(p_pin)) then raise exception 'KTP atau PIN salah. Nendang teko HP tempat KTP-mu digawe.'; end if;
  if p_arah is null or p_arah < 0 or p_arah > 5 then raise exception 'Arah tendangan ora valid.'; end if;
  select b.* into t from public.piala_bagan b
    where now() >= b.mulai and now() < b.selesai and (b.tim_a = w.kecamatan or b.tim_b = w.kecamatan) limit 1;
  if not found then raise exception 'Kec. % ora tanding dino iki. Latihan sik yo!', w.kecamatan; end if;
  perform pg_advisory_xact_lock(hashtext(w.id::text));
  select count(*) into n from public.piala_tendang where warga_id = w.id and (created_at at time zone 'Asia/Jakarta')::date = dino;
  if n >= 5 then raise exception 'Jatah tendanganmu dino iki wis entek (5). Sesuk maneh yo!'; end if;
  -- kiper luwih seneng njogo ngisor; pojok dhuwur gampang meleset
  kiper := case when random() < 0.7 then 3 + floor(random() * 3)::int else floor(random() * 3)::int end;
  if p_arah in (0, 2) and random() < 0.22 then meleset := true; elsif p_arah = 1 and random() < 0.1 then meleset := true; end if;
  gol := not meleset and kiper <> p_arah;
  insert into public.piala_tendang (warga_id, kecamatan, tanding_id, arah, gol) values (w.id, w.kecamatan, t.id, p_arah, gol);
  return json_build_object('gol', gol, 'kiper', kiper, 'meleset', meleset, 'sisa', 4 - n, 'tanding', t.id, 'kecamatan', w.kecamatan);
end $$;
revoke execute on function public.piala_nendang(text, text, int) from public;
grant execute on function public.piala_nendang(text, text, int) to anon, authenticated;

-- BAGAN (hasil undian). Wektu WIB.
insert into public.piala_tanding (id, babak, nomor, tim_a, tim_b, sumber_a, sumber_b, mulai, selesai) values
  (1,  'Kualifikasi', 1, 'Tarik', 'Balongbendo', null, null, '2026-12-15 00:00+07', '2026-12-16 00:00+07'),
  (2,  'Kualifikasi', 2, 'Jabon', 'Krembung',    null, null, '2026-12-15 00:00+07', '2026-12-16 00:00+07'),
  (3,  '16 Besar', 1, 'Sidoarjo', null, null, 1,   '2026-12-16 00:00+07', '2026-12-18 00:00+07'),
  (4,  '16 Besar', 2, 'Krian', 'Gedangan', null, null,      '2026-12-16 00:00+07', '2026-12-18 00:00+07'),
  (5,  '16 Besar', 3, 'Candi', null, null, 2,      '2026-12-16 00:00+07', '2026-12-18 00:00+07'),
  (6,  '16 Besar', 4, 'Sukodono', 'Taman', null, null,      '2026-12-16 00:00+07', '2026-12-18 00:00+07'),
  (7,  '16 Besar', 5, 'Waru', 'Porong', null, null,         '2026-12-16 00:00+07', '2026-12-18 00:00+07'),
  (8,  '16 Besar', 6, 'Buduran', 'Tulangan', null, null,    '2026-12-16 00:00+07', '2026-12-18 00:00+07'),
  (9,  '16 Besar', 7, 'Tanggulangin', 'Sedati', null, null, '2026-12-16 00:00+07', '2026-12-18 00:00+07'),
  (10, '16 Besar', 8, 'Wonoayu', 'Prambon', null, null,     '2026-12-16 00:00+07', '2026-12-18 00:00+07'),
  (11, '8 Besar', 1, null, null, 3, 4,   '2026-12-18 00:00+07', '2026-12-20 00:00+07'),
  (12, '8 Besar', 2, null, null, 5, 6,   '2026-12-18 00:00+07', '2026-12-20 00:00+07'),
  (13, '8 Besar', 3, null, null, 7, 8,   '2026-12-18 00:00+07', '2026-12-20 00:00+07'),
  (14, '8 Besar', 4, null, null, 9, 10,  '2026-12-18 00:00+07', '2026-12-20 00:00+07'),
  (15, 'Semifinal', 1, null, null, 11, 12, '2026-12-20 00:00+07', '2026-12-22 00:00+07'),
  (16, 'Semifinal', 2, null, null, 13, 14, '2026-12-20 00:00+07', '2026-12-22 00:00+07'),
  (17, 'Final', 1, null, null, 15, 16,     '2026-12-22 00:00+07', '2026-12-23 00:00+07')
on conflict (id) do nothing;
