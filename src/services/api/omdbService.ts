const OMDB_API_KEY = 'abc94b8a';
const BASE_URL = 'https://www.omdbapi.com';

export type OMDBMovie = {
    imdbID: string;
    Title: string;
    Year: string;
    Rated: string;
    Runtime: string;
    Genre: string;
    Director: string;
    Actors: string;
    Plot: string;
    Language: string;
    Country: string;
    Awards: string;
    Poster: string;
    imdbRating: string;
    BoxOffice?: string;
    Type: string;
};

export async function searchMovieByTitle(title: string): Promise<OMDBMovie | null> {
    try {
        const res = await fetch(
            `${BASE_URL}/?t=${encodeURIComponent(title)}&type=movie&apikey=${OMDB_API_KEY}`
        );
        const data = await res.json();
        if (data.Response === 'False') return null;
        return data as OMDBMovie;
    } catch {
        return null;
    }
}

export const MOVIE_GENRES = [
    'Action', 'Adventure', 'Animation', 'Biography', 'Comedy',
    'Crime', 'Documentary', 'Drama', 'Fantasy', 'History',
    'Horror', 'Musical', 'Mystery', 'Romance', 'Sci-Fi',
    'Sport', 'Thriller', 'War', 'Western',
] as const;

export type MovieGenre = (typeof MOVIE_GENRES)[number];

export const MOVIE_GENRE_PRESETS: Record<string, string[]> = {
    Action: [
        'John Wick', 'Mad Max: Fury Road', 'The Dark Knight', 'Gladiator', 'Die Hard',
        'Mission: Impossible', 'Top Gun: Maverick', 'The Raid', 'Heat', 'Speed',
        'Terminator 2: Judgment Day', 'Lethal Weapon', 'True Lies', 'The Matrix',
        'Edge of Tomorrow', 'Atomic Blonde', 'Nobody', 'Extraction', 'Sicario',
        'Collateral', 'Man on Fire', 'Kill Bill: Volume 1', 'Taken',
        'The Bourne Identity', 'Hard Boiled', 'Black Hawk Down',
        'The Equalizer', 'Fast Five', 'Crouching Tiger Hidden Dragon',
        'Point Break', 'Face/Off', 'Con Air', 'The Rock',
    ],
    Adventure: [
        'Raiders of the Lost Ark', 'Jurassic Park', 'The Revenant',
        'Interstellar', 'Cast Away', 'The Martian', 'Into the Wild',
        'Life of Pi', 'The Secret Life of Walter Mitty', 'Everest',
        'Wild', 'Unbroken', '127 Hours', 'Rescue Dawn', 'Papillon',
        'The Lost City of Z', 'Apocalypse Now', 'The Treasure of the Sierra Madre',
        'Master and Commander', 'The Mission', 'Seven Years in Tibet',
        'Aguirre the Wrath of God', 'Fitzcarraldo', 'Kon-Tiki',
        'Touching the Void', 'Meru', 'Free Solo', 'The Way Back',
        'Swiss Army Man', 'Alive', 'Deliverance',
    ],
    Animation: [
        'Spider-Man: Into the Spider-Verse', 'Spirited Away', 'The Lion King',
        'Toy Story', 'Up', 'WALL-E', 'Coco', 'Soul', 'Inside Out',
        'Princess Mononoke', 'My Neighbor Totoro', 'Howls Moving Castle',
        'The Tale of Princess Kaguya', 'Wolf Children', 'Your Name',
        'A Silent Voice', 'Grave of the Fireflies', 'Akira',
        'Ghost in the Shell', 'The Incredibles', 'Ratatouille',
        'Finding Nemo', 'Monsters Inc', 'Kung Fu Panda',
        'The Iron Giant', 'Kubo and the Two Strings', 'Isle of Dogs',
        'Fantastic Mr. Fox', 'Persepolis', 'Waltz with Bashir',
        'The Triplets of Belleville', 'Ernest and Celestine',
    ],
    Biography: [
        'The Social Network', 'Bohemian Rhapsody', 'The Theory of Everything',
        'Oppenheimer', 'Ford v Ferrari', 'Rocketman', 'Selma', 'Ray',
        'Walk the Line', 'Lincoln', 'Milk', 'The Imitation Game',
        'Eddie the Eagle', 'I Tonya', 'Sully', 'Moneyball',
        'The Big Short', 'The Founder', 'Steve Jobs',
        'American Gangster', 'Catch Me If You Can', 'Goodfellas',
        'Blow', 'Erin Brockovich', 'A Beautiful Mind', 'Ali',
        'Malcolm X', 'Gandhi', 'Mandela', 'BlacKkKlansman',
        'The Aviator', 'Darkest Hour', 'Churchill',
    ],
    Comedy: [
        'Superbad', 'The Hangover', 'Step Brothers', 'Game Night', 'Free Guy',
        'Knives Out', 'The Grand Budapest Hotel', 'Bridesmaids', 'Anchorman',
        'Dumb and Dumber', 'Home Alone', 'Mrs. Doubtfire', 'Groundhog Day',
        'The Big Lebowski', 'Office Space', 'Idiocracy', 'Borat',
        'In Bruges', 'Hot Fuzz', 'Shaun of the Dead', 'The World\'s End',
        'This Is Spinal Tap', 'Airplane!', 'Naked Gun',
        'Ferris Bueller\'s Day Off', 'Clueless', 'Mean Girls',
        'Napoleon Dynamite', 'Juno', 'Little Miss Sunshine',
        'Silver Linings Playbook', 'Midnight Run',
    ],
    Crime: [
        'The Godfather', 'Pulp Fiction', 'Goodfellas', 'Heat', 'Zodiac',
        'No Country for Old Men', 'Prisoners', 'Fargo', 'The Departed',
        'Chinatown', 'L.A. Confidential', 'Scarface', 'The Usual Suspects',
        'Reservoir Dogs', 'City of God', 'American Gangster',
        'Donnie Brasco', 'Carlito\'s Way', 'A Bronx Tale', 'Mystic River',
        'Gone Baby Gone', 'Memories of Murder', 'Se7en', 'Nightcrawler',
        'Drive', 'Blood Simple', 'Miller\'s Crossing',
        'Road to Perdition', 'A History of Violence', 'Eastern Promises',
        'The Town', 'Michael Clayton',
    ],
    Documentary: [
        'Free Solo', 'The Last Dance', 'Amy', 'Searching for Sugar Man',
        'Won\'t You Be My Neighbor', 'I Am Not Your Negro',
        'The Act of Killing', 'Icarus', 'Citizenfour', 'The Look of Silence',
        'Dear Zachary', 'Man on Wire', 'Samsara', 'Baraka',
        'Bowling for Columbine', 'Super Size Me', 'Food Inc',
        'An Inconvenient Truth', 'March of the Penguins',
        'Jiro Dreams of Sushi', 'The Defiant Ones', 'OJ Made in America',
        '13th', 'Blackfish', 'Enron: The Smartest Guys in the Room',
        'The Thin Blue Line', 'Roger and Me', 'Hoop Dreams',
        'When We Were Kings', 'Senna', 'Exit Through the Gift Shop',
    ],
    Drama: [
        'The Shawshank Redemption', 'Forrest Gump', 'Schindler\'s List',
        'A Beautiful Mind', 'Good Will Hunting', 'Manchester by the Sea',
        'Moonlight', 'Nomadland', 'Marriage Story', 'Roma',
        'Atonement', 'Brokeback Mountain', 'American Beauty',
        'Traffic', 'Babel', 'Amores Perros', 'The Tree of Life',
        'There Will Be Blood', 'Boyhood', 'Joker', 'Parasite',
        'Portrait of a Lady on Fire', 'The Father', 'Minari',
        'Sound of Metal', 'The Power of the Dog', 'Spencer',
        'Requiem for a Dream', 'Whiplash', 'Black Swan',
        'Precious', 'Beasts of the Southern Wild',
    ],
    Fantasy: [
        'The Lord of the Rings: The Fellowship of the Ring',
        'The Lord of the Rings: The Two Towers',
        'The Lord of the Rings: The Return of the King',
        'Harry Potter and the Philosopher\'s Stone',
        'Pan\'s Labyrinth', 'The Princess Bride', 'Big Fish',
        'Stardust', 'Labyrinth', 'The NeverEnding Story',
        'Excalibur', 'Conan the Barbarian', 'The Dark Crystal',
        'Clash of the Titans', 'The Wizard of Oz', 'Edward Scissorhands',
        'Beetlejuice', 'The Shape of Water', 'Amelie', 'Chocolat',
        'Midnight in Paris', 'A Monster Calls', 'The Fall',
        'MirrorMask', 'Kubo and the Two Strings', 'Spirited Away',
        'Princess Mononoke', 'Howls Moving Castle', 'Willow',
        'Legend', 'Dragonslayer',
    ],
    History: [
        'Braveheart', 'Lincoln', 'Lawrence of Arabia', 'Dunkirk',
        'Hacksaw Ridge', '12 Years a Slave', 'Schindler\'s List', 'Patton',
        'The Pianist', 'The King\'s Speech', 'Darkest Hour', 'Churchill',
        'Gettysburg', 'Glory', 'Saving Private Ryan', 'Midway',
        '1917', 'Fury', 'The Thin Red Line', 'Full Metal Jacket',
        'Apocalypse Now', 'Platoon', 'The Deer Hunter', 'Coming Home',
        'Gandhi', 'Mandela', 'Selma', 'BlacKkKlansman',
        'Amistad', 'Dances with Wolves', 'The Last of the Mohicans',
        'Rob Roy',
    ],
    Horror: [
        'Get Out', 'Hereditary', 'The Shining', 'A Quiet Place', 'It',
        'Midsommar', 'The Conjuring', 'Us', 'The Babadook', 'The Witch',
        'Annihilation', 'Halloween', 'A Nightmare on Elm Street',
        'The Texas Chain Saw Massacre', 'The Exorcist',
        'Rosemary\'s Baby', 'Poltergeist', 'Alien', 'The Thing',
        'Jaws', 'Misery', 'Psycho', 'Don\'t Look Now',
        'The Wicker Man', 'Suspiria', 'Ari Aster', 'Doctor Sleep',
        'It Follows', 'The Lighthouse', 'Mandy',
        'Possessor', 'Titane', 'Raw',
    ],
    Musical: [
        'La La Land', 'Whiplash', 'The Greatest Showman', 'Mamma Mia',
        'Chicago', 'Grease', 'Moulin Rouge!', 'Bohemian Rhapsody',
        'Rocketman', 'Yesterday', 'Walk the Line', 'Ray',
        'Dreamgirls', 'Hairspray', 'Little Shop of Horrors',
        'Sweeney Todd: The Demon Barber of Fleet Street',
        'Cabaret', 'All That Jazz', 'West Side Story',
        'Singin\' in the Rain', 'The Sound of Music',
        'Mary Poppins', 'Oliver!', 'Guys and Dolls',
        'An American in Paris', 'Funny Girl', 'My Fair Lady',
        'Fiddler on the Roof', 'Amadeus', 'Once',
        'Eight Miles High', 'Inside Llewyn Davis',
    ],
    Mystery: [
        'Gone Girl', 'Knives Out', 'Se7en', 'Shutter Island', 'Memento',
        'The Prestige', 'Rear Window', 'Zodiac', 'Prisoners', 'Chinatown',
        'L.A. Confidential', 'Mulholland Drive', 'Blue Velvet', 'Lost Highway',
        'The Girl with the Dragon Tattoo', 'Mystic River',
        'Basic Instinct', 'Body Heat', 'Double Indemnity', 'Laura',
        'Rebecca', 'Vertigo', 'North by Northwest', 'The Third Man',
        'Witness for the Prosecution', 'Murder on the Orient Express',
        'Death on the Nile', 'And Then There Were None',
        'The Maltese Falcon', 'Chinatown', 'Angel Heart',
        'Brick', 'Glass Onion',
    ],
    Romance: [
        'The Notebook', 'La La Land', 'Before Sunrise', 'Before Sunset',
        'Eternal Sunshine of the Spotless Mind', 'About Time',
        '500 Days of Summer', 'When Harry Met Sally',
        'Sleepless in Seattle', 'Pretty Woman', 'Dirty Dancing', 'Titanic',
        'Casablanca', 'Roman Holiday', 'Breakfast at Tiffany\'s',
        'Love Actually', 'Notting Hill', 'Pride and Prejudice',
        'Emma', 'Sense and Sensibility', 'Atonement', 'The English Patient',
        'Brokeback Mountain', 'Carol', 'Call Me by Your Name',
        'Portrait of a Lady on Fire', 'Blue Is the Warmest Colour',
        'Her', 'Lost in Translation', 'In the Mood for Love',
        'Chungking Express', 'Amelie',
    ],
    'Sci-Fi': [
        'Interstellar', 'Blade Runner 2049', 'The Matrix', 'Dune',
        'Arrival', 'Ex Machina', 'Inception', 'Annihilation',
        'Her', 'Moon', 'Gravity', 'The Martian', 'Contact',
        '2001: A Space Odyssey', 'Solaris', 'Stalker', 'Alien',
        'Aliens', 'Predator', 'Total Recall', 'Terminator 2: Judgment Day',
        'RoboCop', 'District 9', 'Children of Men', 'Minority Report',
        'A.I. Artificial Intelligence', 'Dark City', 'Brazil',
        'Twelve Monkeys', 'La Jetee', 'Coherence',
        'Primer', 'Timecrimes', 'Under the Skin',
    ],
    Sport: [
        'Rocky', 'Moneyball', 'Rush', 'The Fighter', 'Ford v Ferrari',
        'Whiplash', 'I Tonya', 'Creed', 'Raging Bull', 'Ali',
        'Million Dollar Baby', 'Cinderella Man', 'Eddie the Eagle',
        'Cool Runnings', 'Rudy', 'Remember the Titans', 'Coach Carter',
        'Miracle', 'The Blind Side', 'Invictus', 'The Damned United',
        'Senna', 'Le Mans', 'Days of Thunder',
        'Hoop Dreams', 'When We Were Kings',
        'Warrior', 'Southpaw', 'Bleed for This', 'The Fighter',
        'Foxcatcher', 'Battle of the Sexes', 'Uncut Gems',
    ],
    Thriller: [
        'Parasite', 'Gone Girl', 'Oldboy', 'The Silence of the Lambs',
        'Se7en', 'Zodiac', 'Nightcrawler', 'Prisoners', 'Whiplash',
        'Black Swan', 'Requiem for a Dream', 'No Country for Old Men',
        'There Will Be Blood', 'Sicario', 'Wind River',
        'Hell or High Water', 'A Simple Plan', 'Fargo', 'Blood Simple',
        'The Game', 'Panic Room', 'Rear Window', 'Dial M for Murder',
        'Rope', 'Strangers on a Train', 'North by Northwest',
        'Vertigo', 'Psycho', 'The Conversation', 'All the President\'s Men',
        'Three Days of the Condor', 'Marathon Man',
    ],
    War: [
        'Saving Private Ryan', 'Dunkirk', 'Apocalypse Now', 'Full Metal Jacket',
        'Hacksaw Ridge', '1917', 'Fury', 'The Thin Red Line',
        'Platoon', 'Born on the Fourth of July', 'The Deer Hunter',
        'Das Boot', 'Stalingrad', 'Enemy at the Gates', 'Midway',
        'The Longest Day', 'A Bridge Too Far', 'Patton',
        'The Great Escape', 'The Bridge on the River Kwai',
        'Schindler\'s List', 'The Pianist', 'Life Is Beautiful',
        'Come and See', 'Grave of the Fireflies', 'Waltz with Bashir',
        'Casualties of War', 'Jarhead', 'Generation Kill',
        'The Hurt Locker', 'Zero Dark Thirty', 'American Sniper',
    ],
    Western: [
        'Once Upon a Time in the West', 'The Good, the Bad and the Ugly',
        'True Grit', 'Django Unchained', 'No Country for Old Men',
        'Unforgiven', 'Tombstone', 'Butch Cassidy and the Sundance Kid',
        'The Wild Bunch', 'Stagecoach', 'Shane', 'High Noon',
        'The Searchers', 'A Fistful of Dollars', 'For a Few Dollars More',
        'The Magnificent Seven', '3:10 to Yuma', 'Open Range', 'Silverado',
        'Dances with Wolves', 'Pat Garrett and Billy the Kid',
        'McCabe and Mrs. Miller', 'The Assassination of Jesse James',
        'Meek\'s Cutoff', 'Bone Tomahawk', 'The Hateful Eight',
        'Slow West', 'Hostiles', 'Brimstone',
        'News of the World', 'The Power of the Dog',
    ],
};