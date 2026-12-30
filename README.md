# Analizator partii szachowych z chess.com (Stockfish 19)

## Jak używać

### Aplikacja na Windows (.exe) – najszybciej
Z zakładki **[Releases](../../releases)** pobierz jeden z plików:
- `Analizator-partii-Setup-….exe` – instalator, robi skrót na pulpicie,
- `Analizator-partii-…-bez-instalacji.exe` – jeden plik, uruchamiasz dwuklikiem bez instalowania.
 Aplikacja ma w środku natywnego Stockfisha 19, który liczy ok. 3 razy szybciej niż wersja w przeglądarce i korzysta ze wszystkich rdzeni. Działa tak samo jak strona.
Windows może przy pierwszym uruchomieniu pokazać ostrzeżenie SmartScreen („nieznany wydawca”), bo aplikacja nie jest podpisana płatnym certyfikatem. Kliknij wtedy **Więcej informacji → Uruchom mimo to**.

Instalator buduje automat GitHuba (`.github/workflows/desktop.yml`, kod aplikacji w `desktop/`) po każdej zmianie aplikacji na gałęzi `main` (albo ręcznie w zakładce Actions).

### Jako strona – wystarczy jeden plik `index.html`
1. Wgraj `index.html` do repozytorium na GitHubie (Add file → Upload files).
2. Włącz stronę: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, wybierz gałąź `main`, folder `/ (root)` i kliknij **Save**.
3. Po ok. minucie strona działa pod adresem `https://<twoj-login>.github.io/<nazwa-repo>/`.

Strona przy pierwszym wejściu pobiera pełny Stockfish 19 z oficjalnego rejestru npm (ok. 160 MB, tylko raz) i sprawdza jego sumę kontrolną sha512. Potem trzyma go w pamięci przeglądarki. W czasie pobierania działa wbudowana wersja lite. W zakładce **Analiza** możesz przełączać „Silnik: pełny / lite”.
Strona z prywatnego repozytorium wymaga płatnego planu GitHub. Na darmowym koncie repo musi być publiczne.

Ten sam `index.html` działa też po otwarciu dwuklikiem na komputerze.

Plik `coi-serviceworker.js` obok `index.html` włącza na GitHub Pages liczenie na wszystkich rdzeniach procesora (wielowątkowy Stockfish). Bez niego strona też działa, ale wolniej.

**Szybkość analizy:** silnik dostaje limit czasu na pozycję. Partia 40 ruchów to ok. 1 min w trybie „Szybko” i ok. 1,5 min w trybie „Fast” (zależy od komputera).

### Opcjonalnie: wielowątkowy pełny silnik
- **Na komputerze:** uruchom `start.bat` (Windows) albo `./start.sh` (Mac/Linux). Potrzebny jest [Python 3](https://www.python.org/downloads/). Skrypt pobiera silnik do folderu `engine/`, włącza lokalny serwer i otwiera analizator.
- **Na GitHub Pages:** ustaw Source: **GitHub Actions** i uruchom ręcznie automat „Strona” (Actions → Run workflow). Automat dołoży silnik i service worker, który włącza wielowątkowość.

### Ustawienia
Przycisk **⚙ Ustawienia** (jak w chess.com): rodzaj analizy partii, silnik szachowy (Stockfish 19 pełny albo lite), maksymalny czas liczenia i liczba wariantów (1–5).

### Potem
1. Wpisz swój nick z chess.com i kliknij **Pobierz partie**. Najpierw wczytuje się ostatni miesiąc (albo więcej, aż będzie min. 30 partii). Przycisk **Wczytaj wszystkie** pobiera całą historię.
2. Kliknij partię. Stockfish oceni każdy ruch, a wynik zobaczysz w zakładce **Analiza**.

## Co jest w środku
- Oceny ruchów według modelu Expected Points (zmiana szans na wygraną 0.00–1.00, łagodniej dla niżej notowanych graczy – liczy się ranking gracza, który wykonuje ruch):
  - Najlepszy (Best) – strata 0.00, Bardzo dobry (Excellent) – do 0.02, Dobry (Good) – 0.02–0.05,
  - Niedokładność (Inaccuracy) – 0.05–0.10, Błąd (Mistake) – 0.10–0.25, Poważny błąd (Blunder) – od 0.25 (chess.com podaje 0.20, ale na prawdziwych partiach jego oceny wychodzą bliżej 0.25),
  - Książkowy (Book), Wymuszony (Forced),
  - Wspaniały (Great, `!`) – kluczowy ruch: drugi najlepszy jest wyraźnie gorszy (ratunek, zamiana remisu w wygraną, ukaranie błędu przeciwnika),
  - Genialny (Brilliant, `!!`) – (prawie) najlepszy ruch będący poprawnym poświęceniem; po nim nie stoisz gorzej, a bez niego pozycja nie była już całkowicie wygrana,
  - Podchwytliwy (Tricky, `!?`) – ruch „dobry” lub „niedokładność”, który stawia rywala przed trudnym problemem (szach, widełki, atak na cenniejszą figurę, groźba mata, poświęcenie) i zostawia mu tylko jedną dobrą odpowiedź,
  - Przeoczenie (Miss) – niewykorzystanie poważnego błędu przeciwnika i zaprzepaszczenie wygrywającej pozycji.
- Przy każdym ruchu jest wyjaśnienie oceny: ofiara materiału, jedyny dobry ruch, figura bez obrony, przegapiony mat albo bicie, linia przeciwnika.
- Zielona strzałka pokazuje ruch, który był lepszy od zagranego. Niebieska pokazuje najlepszy ruch w obecnej pozycji.
- Figury można przeciągać albo klikać. Powstaje wtedy wariant, a silnik ocenia każdy Twój ruch. Kliknięcie linii silnika gra ją na planszy.
- Dokładność (Accuracy) obu graczy, wykres przewagi, liczba ruchów w każdej kategorii, nazwa debiutu.
- Klawisze: ← → (ruchy), Home/End, F (obrót planszy).

## Różnice względem chess.com
- Pełny Stockfish 19 to pełna sieć NNUE w WASM. Liczy w przeglądarce, więc jest wolniejszy niż serwery chess.com: analiza partii trwa ok. 1–2 min na głębokości 16. Jeśli to za długo, zmniejsz głębokość. Sam `index.html` używa pełnego silnika na jednym wątku albo wersji lite, która jest szybsza, ale trochę słabsza.
- Algorytm ocen i Accuracy (CAPS2) chess.com nie jest publiczny. Tutaj użyty jest model „szans na wygraną” z tymi samymi progami, które opisuje chess.com, więc wyniki są bardzo podobne, ale nie identyczne. Dla porównania pokazujemy też Accuracy z chess.com, jeśli partia je ma.

## Dla programistów
Źródła są w `src/`. Po zmianach uruchom `python3 src/build.py`, żeby z nich zbudować nowy `index.html`.
Licencje: coi-serviceworker (MIT), Stockfish i stockfish.js (GPLv3), chess.js (BSD-2), figury cburnett (GPLv2+), baza debiutów lichess chess-openings (CC0).
