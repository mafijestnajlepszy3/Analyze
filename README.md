# Analizator partii szachowych z chess.com (Stockfish 19)

## Jak używać

### Jako strona internetowa (GitHub Pages)
Repozytorium samo publikuje się jako strona z pełnym Stockfishem 19.
1. Na GitHubie: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Po każdym wgraniu zmian na `main` automat (zakładka **Actions**) buduje stronę, pobiera pełny silnik i ją publikuje. Trwa to ok. 2 minuty.
3. Strona jest pod adresem `https://<twoj-login>.github.io/<nazwa-repo>/`.

Przy pierwszym wejściu strona przeładuje się raz sama, bo service worker włącza wtedy wielowątkowy silnik. Przeglądarka pobiera silnik (ok. 100 MB) przy pierwszej analizie, potem trzyma go w pamięci podręcznej.
Uwaga: strona z prywatnego repozytorium wymaga płatnego planu GitHub. Na darmowym koncie ustaw repo jako publiczne (Settings → General → Change visibility).

### Pełny Stockfish 19 (zalecane) na swoim komputerze
1. Pobierz repozytorium (Code → Download ZIP) i rozpakuj je.
2. Uruchom **`start.bat`** (Windows) albo `./start.sh` (Mac/Linux). Potrzebny jest [Python 3](https://www.python.org/downloads/).
3. Za pierwszym razem skrypt pobiera pełny Stockfish 19 (ok. 160 MB, z oficjalnego rejestru npm), sprawdza jego sumę kontrolną i zapisuje go w folderze `engine/`. Potem uruchamia lokalny serwer i otwiera analizator w przeglądarce. Silnik liczy na kilku wątkach procesora.
4. Okno skryptu musi zostać otwarte, dopóki korzystasz z analizatora.

### Szybko, bez instalacji (Stockfish 19 lite)
Otwórz `analizator.html` dwuklikiem. Działa od razu, ale z mniejszą siecią neuronową (wersja lite).

Nazwa silnika obok linii w zakładce **Analiza** pokazuje, która wersja działa.

### Potem
1. Wpisz swój nick z chess.com i kliknij **Pobierz partie**. Najpierw wczytuje się ostatni miesiąc (albo więcej, aż będzie min. 30 partii). Przycisk **Wczytaj wszystkie** pobiera całą historię.
2. Kliknij partię. Stockfish oceni każdy ruch, a wynik zobaczysz w zakładce **Analiza**.

## Co jest w środku
- Oceny ruchów jak w chess.com Game Review: Genialny (Brilliant), Świetny (Great), Najlepszy, Doskonały, Dobry, Teoretyczny (Book), Niedokładność, Pomyłka, Przeoczenie (Miss), Podstawka (Blunder).
- Przy każdym ruchu jest wyjaśnienie oceny: ofiara materiału, jedyny dobry ruch, figura bez obrony, przegapiony mat albo bicie, linia przeciwnika.
- Zielona strzałka pokazuje ruch, który był lepszy od zagranego. Niebieska pokazuje najlepszy ruch w obecnej pozycji.
- Figury można przeciągać albo klikać. Powstaje wtedy wariant, a silnik ocenia każdy Twój ruch. Kliknięcie linii silnika gra ją na planszy.
- Dokładność (Accuracy) obu graczy, wykres przewagi, liczba ruchów w każdej kategorii, nazwa debiutu.
- Klawisze: ← → (ruchy), Home/End, F (obrót planszy).

## Różnice względem chess.com
- Przez `start.py` działa pełny Stockfish 19 (pełna sieć NNUE, wielowątkowy WASM). Liczy w przeglądarce, więc jest wolniejszy niż serwery chess.com: analiza partii trwa ok. 1–2 min na głębokości 16. Jeśli to za długo, zmniejsz głębokość. Po dwukliku na `analizator.html` działa wersja lite, która jest szybsza, ale trochę słabsza.
- Algorytm ocen i Accuracy (CAPS2) chess.com nie jest publiczny. Tutaj użyty jest model „szans na wygraną” z tymi samymi progami, które opisuje chess.com, więc wyniki są bardzo podobne, ale nie identyczne. Dla porównania pokazujemy też Accuracy z chess.com, jeśli partia je ma.

## Dla programistów
Źródła są w `src/`. Po zmianach uruchom `python3 src/build.py`, żeby z nich zbudować nowy `analizator.html`.
Licencje: coi-serviceworker (MIT), Stockfish i stockfish.js (GPLv3), chess.js (BSD-2), figury cburnett (GPLv2+), baza debiutów lichess chess-openings (CC0).
