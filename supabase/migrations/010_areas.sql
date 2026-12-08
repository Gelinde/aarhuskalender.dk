create table areas (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  excerpt text,
  body text,
  seo_title text,
  seo_description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into areas (name, slug, sort_order) values
  ('Trøjborg', 'troejborg', 1),
  ('Frederiksbjerg', 'frederiksbjerg', 2),
  ('CeresByen', 'ceresbyen', 3),
  ('Risskov Brynet', 'risskov-brynet', 4),
  ('Latinerkvarteret', 'latinerkvarteret', 5),
  ('Bispehaven', 'bispehaven', 6),
  ('Gellerupparken', 'gellerupparken', 7),
  ('Øgadekvarteret', 'oegadekvarteret', 8),
  ('Skjoldhøjparken', 'skjoldhoejparken', 9),
  ('Katrinebjerg', 'katrinebjerg', 10),
  ('Langenæs', 'langenaes', 11),
  ('Grøfthøjparken', 'groefthoejparken', 12),
  ('Fredensvang', 'fredensvang', 13),
  ('Herredsvang', 'herredsvang', 14),
  ('Risskov Engby', 'risskov-engby', 15),
  ('Skelager', 'skelager', 16),
  ('Møllevangen', 'moellevangen', 17),
  ('Kalenderkvarteret', 'kalenderkvarteret', 18),
  ('Vorrevangen', 'vorrevangen', 19),
  ('Nørre Stenbro', 'noerre-stenbro', 20),
  ('Markjorder', 'markjorder', 21),
  ('Rosenhøj', 'rosenhoej', 22),
  ('Toveshøj', 'toveshoej', 23),
  ('Vesterbro', 'vesterbro', 24),
  ('Christiansbjerg', 'christiansbjerg', 25),
  ('Fuglebakken', 'fuglebakken', 26),
  ('Kødbyen', 'koedbyen', 27),
  ('Kongsvang', 'kongsvang', 28),
  ('Aarhus Ø', 'aarhus-oe', 29),
  ('Midtbyen', 'midtbyen', 30),
  ('Godsbanen', 'godsbanen', 31),
  ('Sydhavnen', 'sydhavnen', 32),
  ('Marselisborgkvarteret', 'marselisborgkvarteret', 33),
  ('Universitetsparken', 'universitetsparken', 34),
  ('Aldersro', 'aldersro', 35),
  ('Knudris', 'knudris', 36),
  ('Hasle', 'hasle', 37),
  ('Åbyhøj', 'aabyhoej', 38),
  ('Brabrand', 'brabrand', 39),
  ('Frydenlund', 'frydenlund', 40),
  ('Ellekær', 'ellekaer', 41),
  ('Vejlby', 'vejlby', 42),
  ('Vejlby-Risskov', 'vejlby-risskov', 43),
  ('Risskov', 'risskov', 44),
  ('Riisvangen', 'riisvangen', 45),
  ('Riis Skov', 'riis-skov', 46),
  ('Skejby', 'skejby', 47),
  ('Brendstrup', 'brendstrup', 48),
  ('Bindesbøll Byen', 'bindesboell-byen', 49),
  ('Lisbjerg', 'lisbjerg', 50),
  ('Lisbjerg-Terp', 'lisbjerg-terp', 51),
  ('Tilst', 'tilst', 52),
  ('Gellerup', 'gellerup', 53),
  ('Bispetoften', 'bispetoften', 54),
  ('Mølleengen', 'moelleengen', 55),
  ('Mølletoften', 'moelletoften', 56),
  ('Møllevangskvarteret', 'moellevangskvarteret', 57),
  ('Komponistkvarteret', 'komponistkvarteret', 58),
  ('Kalkværksgrunden', 'kalkvaerksgrunden', 59),
  ('Viby', 'viby', 60),
  ('Viby Syd', 'viby-syd', 61),
  ('Søndervangskvarteret', 'soendervangskvarteret', 62),
  ('Højbjerg', 'hoejbjerg', 63),
  ('Holme', 'holme', 64),
  ('Skåde', 'skaade', 65),
  ('Skåde Bakker', 'skaade-bakker', 66),
  ('Stavtrup', 'stavtrup', 67),
  ('Ormslev', 'ormslev', 68),
  ('Tranbjerg', 'tranbjerg', 69),
  ('Hasselager', 'hasselager', 70),
  ('Kolt', 'kolt', 71),
  ('Beder', 'beder', 72),
  ('Malling', 'malling', 73),
  ('Mårslet', 'maarslet', 74),
  ('Solbjerg', 'solbjerg', 75),
  ('Egå', 'egaa', 76),
  ('Skæring', 'skaering', 77),
  ('Lystrup', 'lystrup', 78),
  ('Hjortshøj', 'hjortshoej', 79),
  ('Studstrup', 'studstrup', 80),
  ('Mundelstrup', 'mundelstrup', 81),
  ('Harlev', 'harlev', 82),
  ('Framlev', 'framlev', 83),
  ('Kasted', 'kasted', 84),
  ('Borum', 'borum', 85),
  ('Skejbygård', 'skejbygaard', 86),
  ('Storhøj', 'storhoej', 87);

alter table venues add column area_id uuid references areas (id) on delete set null;
alter table restaurants add column area_id uuid references areas (id) on delete set null;

update venues v
set area_id = a.id
from areas a
where v.district is not null
  and lower(v.district) = lower(a.name);

update restaurants r
set area_id = a.id
from areas a
where r.district is not null
  and lower(r.district) = lower(a.name);

alter table venues drop column district;
alter table restaurants drop column district;

create index venues_area_id_idx on venues (area_id);
create index restaurants_area_id_idx on restaurants (area_id);

create trigger areas_updated_at
  before update on areas
  for each row execute procedure set_updated_at();

alter table areas enable row level security;

drop policy if exists areas_public_read on areas;
create policy areas_public_read on areas
  for select using (true);
