<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Radar Carburant</title>
    let maCarte = null;

// Étape 1 : Déclenchée par le clic sur le bouton HTML
function initialiserRecherche() {
    if (!navigator.geolocation) {
        alert("La géolocalisation n'est pas supportée par ton navigateur.");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            // On initialise ou repositionne la carte sur l'utilisateur
            configurerCarte(lat, lng);
            // On lance la recherche des stations
            recupererDonneesStations(lat, lng);
        },
        (error) => {
            alert("Impossible de te localiser. Vérifie les autorisations de ton navigateur.");
        }
    );
}

// Étape 2 : Création de la carte visuelle
function configurerCarte(lat, lng) {
    // Si la carte existe déjà, on ne la recrée pas, on déplace juste le viseur
    if (maCarte) {
        maCarte.setView([lat, lng], 13);
        return;
    }

    // Initialisation de la carte Leaflet
    maCarte = L.map('map').setView([lat, lng], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(maCarte);

    // Marqueur pour la position de l'utilisateur
    L.marker([lat, lng]).addTo(maCarte).bindPopup("<b>Tu es ici</b>").openPopup();
}

// Étape 3 : Requête à l'API de l'État (via la plateforme OpenDataSoft)
async function recupererDonneesStations(lat, lng) {
    const rayonEnMetres = 10000; // Rayon de 10 km
    // Requête filtrée par distance par rapport à ton point (lat, lng)
    const url = `https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-temps-reel/records?where=within_distance(geom, geom'POINT(${lng} ${lat})', ${rayonEnMetres}m)&limit=40`;

    try {
        const reponse = await fetch(url);
        if (!reponse.ok) throw new Error("Erreur réseau");
        
        const donnees = await reponse.json();
        placerMarqueursStations(donnees.results);
    } catch (erreur) {
        console.error("Échec de la récupération des prix :", erreur);
    }
}

// Étape 4 : Traitement des données et affichage des cibles sur la carte
function placerMarqueursStations(stations) {
    stations.forEach(station => {
        // L'API fournit la position dans le champ geom (lon, lat)
        if (station.geom && station.geom.lon && station.geom.lat) {
            const sLat = station.geom.lat;
            const sLng = station.geom.lon;
            const nom = station.nom || "Station Service";
            const adresse = station.adresse || "Adresse non renseignée";

            // Construction du texte qui s'affichera au clic sur le marqueur
            let popUpContenu = `<b>${nom}</b><br><small>${adresse}</small><br><hr>`;

            // Traitement des prix : l'API renvoie souvent une chaîne formatée ou des champs dédiés
            // Dans ce flux précis, les prix sont souvent stockés sous forme de liste JSON ou de champs plats.
            // On vérifie si la donnée brute contient des infos de prix valides
            if (station.gazole_prix) popUpContenu += `Gazole : <b>${station.gazole_prix} €</b><br>`;
            if (station.sp95_prix) popUpContenu += `SP95 : <b>${station.sp95_prix} €</b><br>`;
            if (station.sp98_prix) popUpContenu += `SP98 : <b>${station.sp98_prix} €</b><br>`;
            if (station.e10_prix) popUpContenu += `E10 : <b>${station.e10_prix} €</b><br>`;

            // Ajout du marqueur de la station sur la carte
            L.marker([sLat, sLng]).addTo(maCarte).bindPopup(popUpContenu);
        }
    });
}