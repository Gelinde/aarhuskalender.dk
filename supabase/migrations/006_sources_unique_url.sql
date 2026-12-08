delete from sources a
using sources b
where a.url = b.url
  and (
    a.created_at > b.created_at
    or (a.created_at = b.created_at and a.id > b.id)
  );

create unique index if not exists sources_url_key on sources (url);
