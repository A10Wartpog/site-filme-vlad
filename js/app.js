const API_URL = 'https://api.themoviedb.org/3';

const dateFormat = new Intl.DateTimeFormat('ro-RO', { dateStyle: 'long', timeZone: 'UTC' });
const ratingFormat = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 1 });

async function tmdb(path, params = {}) {
  const url = new URL(API_URL + path);
  url.search = new URLSearchParams({ api_key: TMDB_API_KEY, language: 'ro-RO', ...params });
  const response = await fetch(url);
  if (!response.ok) throw new Error(response.status);
  return response.json();
}

function app() {
  return {
    page: 'home',
    movies: [],
    actors: [],
    menuOpen: false,
    movie: null,
    person: null,
    genres: [],
    query: '',
    genre: '',
    sort: 'popularity.desc',
    loading: false,
    error: '',
    request: 0,

    async init() {
      window.addEventListener('hashchange', () => this.route());
      // Căutarea readuce vizitatorul pe pagina principală.
      this.$watch('query', () => (this.page === 'home' ? this.load() : (location.hash = '#/')));
      this.route();
      try {
        this.genres = (await tmdb('/genre/movie/list')).genres;
      } catch {
        // Eroarea este afișată deja de load().
      }
    },

    // Adrese: #/ , #/actori , #/despre , #/film/ID , #/actor/ID
    route() {
      const path = location.hash.replace(/^#\/?/, '');
      const [, type, id] = path.match(/^(film|actor)\/(\d+)$/) || [];
      this.page = type || (path === '' ? 'home' : ['actori', 'despre'].includes(path) ? path : '404');
      window.scrollTo(0, 0);
      this.load(id);
    },

    async load(id = location.hash.split('/')[2]) {
      // Ignorăm răspunsurile cererilor mai vechi.
      const request = ++this.request;
      this.loading = true;
      this.error = '';
      this.movies = [];
      this.actors = [];
      this.movie = null;
      this.person = null;
      const titles = { actori: 'Actori - ', despre: 'Despre - ', 404: 'Pagină negăsită - ' };
      document.title = `${titles[this.page] || ''}PopcornIt!`;
      try {
        if (this.page === 'film') {
          const movie = await tmdb(`/movie/${id}`, { append_to_response: 'credits' });
          if (request !== this.request) return;
          this.movie = movie;
          document.title = `${movie.title} - PopcornIt!`;
        } else if (this.page === 'actor') {
          const person = await tmdb(`/person/${id}`, { append_to_response: 'movie_credits' });
          if (request !== this.request) return;
          this.person = person;
          // Un actor poate avea mai multe roluri în același film.
          const unique = new Map(person.movie_credits.cast.filter(m => !m.adult).map(m => [m.id, m]));
          this.movies = [...unique.values()].sort((a, b) => b.popularity - a.popularity);
          document.title = `${person.name} - PopcornIt!`;
        } else if (this.page === 'actori') {
          const data = await tmdb('/person/popular');
          if (request !== this.request) return;
          // TMDB include aici și regizori sau alte persoane.
          this.actors = data.results.filter(p => !p.adult && p.known_for_department === 'Acting');
        } else if (this.page === 'home') {
          const data = this.query.trim()
            ? await tmdb('/search/movie', { query: this.query.trim() })
            : await tmdb('/discover/movie', this.discoverParams());
          if (request !== this.request) return;
          this.movies = data.results;
        }
      } catch (e) {
        if (request !== this.request) return;
        // Film sau actor inexistent.
        if (e.message === '404') {
          this.page = '404';
          document.title = 'Pagină negăsită - PopcornIt!';
        }
        else this.error = 'Nu am putut încărca datele. Verifică conexiunea la internet și cheia API.';
      }
      this.loading = false;
    },

    discoverParams() {
      const params = { sort_by: this.sort, with_genres: this.genre };
      // Fără un număr minim de voturi, filmele cu un singur vot de 10 ar fi primele.
      if (this.sort === 'vote_average.desc') params['vote_count.gte'] = 200;
      // Excludem filmele care nu au apărut încă și pe cele aproape fără voturi.
      if (this.sort === 'primary_release_date.desc') {
        params['primary_release_date.lte'] = new Date().toISOString().slice(0, 10);
        params['vote_count.gte'] = 10;
      }
      return params;
    },

    image(path, width) {
      return path ? `https://image.tmdb.org/t/p/w${width}${path}` : null;
    },

    date(value) {
      return value ? dateFormat.format(new Date(value)) : 'Dată necunoscută';
    },

    rating(film) {
      return film.vote_count ? `★ ${ratingFormat.format(film.vote_average)} / 10` : 'Fără notă';
    },
  };
}
