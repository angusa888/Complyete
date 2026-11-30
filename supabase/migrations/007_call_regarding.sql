-- Thadd's phone log has a "Re:" line, usually a property address. A caller can ask
-- about a property nobody has entered yet, so calls keep it as free text.
alter table public.call_logs add column regarding text check (char_length(regarding) <= 500);
