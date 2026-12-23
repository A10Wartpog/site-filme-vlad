const API_URL = 'https://api.themoviedb.org/3';

const dateFormat = new Intl.DateTimeFormat('ro-RO', { dateStyle: 'long', timeZone: 'UTC' });
const ratingFormat = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 1 });

// Derulare lină cu rotița (biblioteca Lenis). Dacă nu se încarcă, rămâne derularea obișnuită.
const lenis = window.Lenis && new Lenis({ autoRaf: true });

async function tmdb(path, params = {}) {
  const url = new URL(API_URL + path);
  url.search = new URLSearchParams({ api_key: TMDB_API_KEY, language: 'ro-RO', ...params });
  const response = await fetch(url);
  if (!response.ok) throw new Error(response.status);
  return response.json();
}

// MyMemory primește cel mult 500 de caractere odată: tăiem la final de propoziție, altfel între cuvinte.
const CHUNK = /\S[\s\S]{0,499}(?:(?<=[.!?])(?=\s)|$)|\S[\s\S]{0,499}(?=\s)|\S+/g;

async function translateChunk(text) {
  const url = 'https://api.mymemory.translated.net/get?' + new URLSearchParams({ q: text, langpair: 'en|ro', ...(TRANSLATE_EMAIL && { de: TRANSLATE_EMAIL }) });
  const data = await (await fetch(url)).json();
  // La limita zilnică, în locul traducerii vine un avertisment în engleză.
  if (Number(data.responseStatus) !== 200 || data.quotaFinished) throw new Error('translate');
  // Unele răspunsuri conțin entități HTML, de exemplu &#39;.
  return new DOMParser().parseFromString(data.responseData.translatedText, 'text/html').documentElement.textContent;
}

async function translate(text) {
  const paragraphs = text.split(/\n+/).map(async p => (await Promise.all((p.match(CHUNK) || []).map(translateChunk))).join(' '));
  return (await Promise.all(paragraphs)).join('\n\n');
}

function app() {
  return {
    page: 'home',
    movies: [],
    actors: [],
    lastPage: 1,
    totalPages: 1,
    loadingMore: false,
    movie: null,
    person: null,
    genres: [],
    query: '',
    genre: '',
    sort: 'popularity.desc',
    loading: false,
    translating: false,
    translated: false,
    error: '',
    request: 0,

    async init() {
      window.addEventListener('hashchange', () => this.route());
      // Căutarea există doar pe paginile cu filme și cu actori.
      this.$watch('query', () => ['home', 'actori'].includes(this.page) && this.load());
      this.route();
      try {
        this.genres = (await tmdb('/genre/movie/list')).genres;
      } catch {
        // Eroarea este afișată deja de load().
      }
    },

    // Butonul galben din meniu: 0 Filme, 1 Actori, 2 Despre, -1 niciunul.
    get tab() {
      return { home: 0, film: 0, actori: 1, actor: 1, despre: 2 }[this.page] ?? -1;
    },

    // Adrese: #/ , #/actori , #/despre , #/film/ID , #/actor/ID
    route() {
      const path = location.hash.replace(/^#\/?/, '');
      const [, type, id] = path.match(/^(film|actor)\/(\d+)$/) || [];
      this.page = type || (path === '' ? 'home' : ['actori', 'despre'].includes(path) ? path : '404');
      lenis?.reset(); // oprește alunecarea rămasă de pe pagina veche
      window.scrollTo(0, 0);
      this.load(id);
    },

    async load(id = location.hash.split('/')[2]) {
      // Ignorăm răspunsurile cererilor mai vechi.
      const request = ++this.request;
      this.loading = true;
      this.translating = false;
      this.translated = false;
      this.error = '';
      this.movies = [];
      this.lastPage = 1;
      this.totalPages = 1;
      this.loadingMore = false;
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
          this.fillRomanian(this.movie, 'overview', `/movie/${id}`);
          document.title = `${movie.title} - PopcornIt!`;
        } else if (this.page === 'actor') {
          const person = await tmdb(`/person/${id}`, { append_to_response: 'movie_credits' });
          if (request !== this.request) return;
          this.person = person;
          this.fillRomanian(this.person, 'biography', `/person/${id}`);
          // Un actor poate avea mai multe roluri în același film.
          const unique = new Map(person.movie_credits.cast.filter(m => !m.adult).map(m => [m.id, m]));
          this.movies = [...unique.values()].sort((a, b) => b.popularity - a.popularity);
          document.title = `${person.name} - PopcornIt!`;
        } else if (this.page === 'actori') {
          const query = this.query.trim();
          const data = await (query ? tmdb('/search/person', { query }) : tmdb('/person/popular'));
          if (request !== this.request) return;
          // TMDB include aici și regizori sau alte persoane.
          this.actors = data.results.filter(p => !p.adult && p.known_for_department === 'Acting');
        } else if (this.page === 'home') {
          const data = await this.fetchMovies(1);
          if (request !== this.request) return;
          this.movies = data.results;
          // TMDB nu răspunde peste pagina 500.
          this.totalPages = Math.min(data.total_pages, 500);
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

    fetchMovies(page) {
      return this.query.trim()
        ? tmdb('/search/movie', { query: this.query.trim(), page })
        : tmdb('/discover/movie', { ...this.discoverParams(), page });
    },

    async loadMore() {
      const request = this.request;
      this.loadingMore = true;
      this.error = '';
      try {
        const data = await this.fetchMovies(this.lastPage + 1);
        if (request !== this.request) return;
        // Un film poate apărea pe două pagini dacă lista se schimbă între cereri.
        const shown = new Set(this.movies.map(m => m.id));
        this.movies.push(...data.results.filter(m => !shown.has(m.id)));
        this.lastPage++;
      } catch {
        if (request !== this.request) return;
        this.error = 'Nu am putut încărca datele. Verifică conexiunea la internet și cheia API.';
      }
      this.loadingMore = false;
    },

    directors(movie) {
      return movie.credits.crew.filter(p => p.job === 'Director').map(p => p.name).join(', ');
    },

    // Dacă TMDB nu are textul în română, îl traducem din engleză.
    async fillRomanian(item, field, path) {
      if (item[field]) return;
      const request = this.request;
      this.translating = true;
      try {
        // Păstrăm traducerea în browser, ca să nu consumăm de două ori limita zilnică.
        let text = localStorage.getItem('tr:' + path);
        if (!text) {
          const english = (await tmdb(path, { language: 'en-US' }))[field];
          if (english) {
            text = await translate(english);
            localStorage.setItem('tr:' + path, text);
          }
        }
        if (text && request === this.request) {
          item[field] = text;
          this.translated = true;
        }
      } catch {
        // Rămâne mesajul că textul nu este disponibil.
      }
      if (request === this.request) this.translating = false;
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
