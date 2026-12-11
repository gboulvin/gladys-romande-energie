# Romande Energie

Tarifs et consommation de votre espace client Romande Energie dans Gladys (Suisse, cloud).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Romande Energie** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration**, saisissez l'e-mail et le mot de passe de votre espace client Romande Energie, puis l'intervalle de rafraîchissement (15 minutes minimum, une heure par défaut). **Tester la connexion** les vérifie. Les identifiants ne sont envoyés qu'à Romande Energie.

## Appareils

L'appareil **Romande Energie** apparaît dans l'onglet Découverte. Il contient les tarifs haut et bas (CHF/kWh), la consommation totale et la consommation du jour (kWh), rafraîchis à l'intervalle choisi.

## Scènes et tableaux de bord

- **Déclencheur « Tarif modifié »** : émis quand le tarif haut ou bas diffère de la lecture précédente (variables : nouveaux et anciens tarifs).
- **Action « Actualiser les données Romande Energie »** : lit l'espace client maintenant et renvoie tarifs et consommation.
- **Widget « Romande Energie »** : tarifs, consommation du jour, état de l'espace client et bouton d'actualisation.

## Limites

Romande Energie ne publie pas d'API publique : l'intégration lit le service web de l'espace client, qui peut changer sans préavis. Seuls les clients suisses sont concernés.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-romande-energie/issues).
