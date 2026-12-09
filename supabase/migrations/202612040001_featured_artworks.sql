-- The three newly supplied artworks become the homepage selection.
update public.cocktails
set featured = false
where slug not in ('blind-box', 'concordia', 'brewed-and-bestowed');

update public.cocktails
set title_variant = 'bold'
where slug = 'negroni';
