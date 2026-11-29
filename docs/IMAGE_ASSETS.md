# Image assets

Phase 2 reuses the built-in chapter illustrations and exam photos listed below. The illustration library records alternative text, crop position and licence attribution. For a remote image, enter a public HTTPS link and the attribution required by its licence. The browser loads the reference directly without a referrer. Persistent file uploads need an object storage provider.

| Local asset | Source and attribution | Licence and treatment |
| --- | --- | --- |
| `public/images/defence/flight.jpg` | [Su-30 above the Indian landscape](https://commons.wikimedia.org/wiki/File:SU-30.jpg), Indian Air Force | Government Open Data License – India. Cropped and color-graded for display. |
| `public/images/defence/formation.jpg` | [Exercise Garuda 2019](https://commons.wikimedia.org/wiki/File:Su-30MKIs_and_a_Rafale_jet_flying_in_formation_during_Exercise_Garuda_2019.jpg), Ministry of Defence, Government of India | Government Open Data License – India. Cropped and color-graded for display. |
| `public/images/defence/academy.webp` | [Sudan Block, National Defence Academy](https://commons.wikimedia.org/wiki/File:Sudan_Block_NDA.JPG), Nirvanareborn | Public-domain dedication. Resized to 1450px, encoded as WebP and cropped for the CDS card. |
| `public/images/chapters/editorial/*.webp` | Six original ImageGen studio illustrations | One generated contact sheet split into separate optimized images. Blue glass triangle, brushed coins, percentage sculpture, conceptual Parliament model, books and globe. Each asset is locally served. |
| `public/images/chapters/*.svg` | Original artwork | Vector illustrations with studio-style lighting and forms. Includes a triangle sculpture, percentage medallion, globe and typography plaque. |
| `public/brand/*.svg` | User-approved Shourya insignia geometry | Original project brand assets. |

Public attribution appears at `/credits`. Shourya is an independent preparation workspace. Additional artwork may be passed as a custom chapter image, reusable illustration key or subject fallback. The artwork component supports object positioning.

## Phase 1.2 image audit

| Placement | Original / local width | Source and rights | Treatment |
| --- | --- | --- | --- |
| Sign-in Rafale | 5036 × 3391 / 2880 px | [Staff Sgt. Alexander Cook, U.S. Air Force](https://commons.wikimedia.org/wiki/File:U_S_Air_Force_F-35As_and_French_Rafales_perform_formation_flight_over_France_(6650328).jpg), U.S. public domain | WebP at quality 89 from the original, responsive Next image at quality 90. France 2021 caption. The crop reserves vertical detail on desktop and returns to a wide crop on tablets and phones. |
| AFCAT Garuda VII | 2048 × 1526 / 1600 px | [Government of India / Indian Air Force](https://commons.wikimedia.org/wiki/File:Exercise_Garuda_IAF_Su-30_MKI,_French_Rafale,_IAF_Tejas_fly_in_formation.jpg), GODL–India | WebP from the original. The feathered lower edge supports readable card labels. |
| CDS IMA entry | 1024 × 768 / 1024 px | [Chetwode Building by Freakbad 091207](https://commons.wikimedia.org/wiki/File:Chetwode_ima_Dehradun.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Re-encoded as WebP and cropped responsively. The academy is directly identifiable. The source is below the proposed 1200–1600 px range and retains its native resolution. |
| Small welcome thumbnail | 1250 × 986 / 1250 px | Existing Su-30 asset | Kept in its small display slot. |
| Chapter-objectives deck | About 593 × 431 px per native image | Existing studio-style chapter illustrations | Kept in the small carousel tiles. At expanded desktop size the existing source is slightly below high-DPI targets. No enlargement was applied to the local assets. |

The previous Garuda hero file itself was 4000 × 3000. Enlarging a small area of its distant formation weakened perceived detail. The replacement uses a close air-to-air photograph and responsive delivery sized for the actual cover crop. The former NDA photograph remains a correctly labeled NDA asset and is no longer selected for CDS.

## Phase 2.2 exam cards

| Local asset | Documentary source | Licence and adaptation |
| --- | --- | --- |
| afcat-phase22.webp | [Tarang Shakti 26 over Jodhpur](https://commons.wikimedia.org/wiki/File:Multinational_fighters_fly_in_formation_during_Tarang_Shakti_26_(9983879).jpg), A1C Nathaniel Jackson, U.S. Air Force. Indian Air Force Tejas leads a formation including Rafale and Su-30MKI. | U.S. public domain. Original 5743 × 3829, reduced to 1600px and lightly desaturated before WebP optimization. |
| cds-phase22.webp | [IMA passing-out parade at Chetwode Building, June 2011](https://commons.wikimedia.org/wiki/File:The_President,_Smt._Pratibha_Devisingh_Patil_reviewing_the_Passing_Out_Parade_Spring_Term_2011,_Indian_Military_Academy,_at_Dehradun,_Uttarakhand_on_June_11,_2011.jpg), President Secretariat via Press Information Bureau. | GODL–India. Original 2046 × 1401, reduced to 1600px and lightly desaturated before WebP optimization. |

Both assets use responsive Next Image sizing and local, in-frame cropping. Earlier candidate images from Garuda 2010 and the 2007 IMA inspection had weaker subject detail.

## Phase 3

The public hero and active exam use the existing licensed Rafale photograph, independently cropped in frame. The photograph depicts a French Air and Space Force Rafale and is captioned on the landing page. CDS uses the documentary Chetwode Building passing-out parade asset recorded in Phase 2.2. Both are local optimized images with responsive sizes. No generated image was used in this phase.

## Phase 3.1 image assets

- public/images/defence/phase31-cloud-formation.webp is original built-in ImageGen artwork, 1536 × 1024, encoded to WebP at quality 86. It shows a Rafale-inspired formation and is captioned Generated artwork.
- The editorial concept uses the existing licensed documentary Rafale photograph. The feature section uses the existing Chetwode Building documentary photograph listed above.
- public/images/product/*.webp are cropped captures of Shourya preparation screens from isolated fictional fixtures, encoded as WebP. No recruitment tracking view is used in public assets.

## Phase 3.2 flight imagery

- `public/images/defence/flight-aircraft.webp` is original OpenAI ImageGen artwork of a Rafale-inspired aircraft. The transparent 1672 × 941 source is encoded as WebP with alpha, at about 149 KiB. Shourya labels it generated artwork.
- `public/images/defence/flight-horizon.webp` is an original OpenAI ImageGen cloud and mountain environment plate. The source is 2172 × 724 and the optimized file is about 39 KiB. Both generated assets are used under the [OpenAI Terms of Use](https://openai.com/policies/terms-of-use/).
- The examination sequence uses the previously credited generated formation and the documentary Chetwode Building photograph under GODL–India. The product sequence reuses the isolated illustrative screenshots listed above.
