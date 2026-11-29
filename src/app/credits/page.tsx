import Link from "next/link"
export const metadata = { title: "Photo credits" }
export default function Credits() {
  return <main className="standalone"><Link className="text-link" href="/login">Shourya</Link><h1>Photo credits</h1>
    <p>Shourya is an independent preparation workspace.</p>
    <ul>
      <li><a href="https://commons.wikimedia.org/wiki/File:SU-30.jpg">Sukhoi Su-30 above the Indian landscape</a> Â· Indian Air Force</li>
      <li><a href="https://commons.wikimedia.org/wiki/File:Su-30MKIs_and_a_Rafale_jet_flying_in_formation_during_Exercise_Garuda_2019.jpg">Exercise Garuda flight formation</a> Â· Ministry of Defence, Government of India</li>
      <li><a href="https://commons.wikimedia.org/wiki/File:Sudan_Block_NDA.JPG">Sudan Block, National Defence Academy</a> Â· Nirvanareborn, public domain dedication</li>
      <li><a href="https://commons.wikimedia.org/wiki/File:U_S_Air_Force_F-35As_and_French_Rafales_perform_formation_flight_over_France_(6650328).jpg">Dassault Rafale in flight over France</a> Â· U.S. Air Force, public domain in the United States</li>
      <li><a href="https://commons.wikimedia.org/wiki/File:Exercise_Garuda_IAF_Su-30_MKI,_French_Rafale,_IAF_Tejas_fly_in_formation.jpg">Exercise Garuda VII aircraft formation</a> Â· Government of India, GODLâ€“India</li>
      <li><a href="https://commons.wikimedia.org/wiki/File:Chetwode_ima_Dehradun.jpg">Chetwode Building, Indian Military Academy</a> Â· Freakbad 091207, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Re-encoded as WebP and cropped in the interface.</li>
      <li><a href="https://commons.wikimedia.org/wiki/File:Multinational_fighters_fly_in_formation_during_Tarang_Shakti_26_(9983879).jpg">Tarang Shakti 26 aircraft formation</a> · A1C Nathaniel Jackson, U.S. Air Force, U.S. public domain</li>
      <li><a href="https://commons.wikimedia.org/wiki/File:The_President,_Smt._Pratibha_Devisingh_Patil_reviewing_the_Passing_Out_Parade_Spring_Term_2011,_Indian_Military_Academy,_at_Dehradun,_Uttarakhand_on_June_11,_2011.jpg">IMA passing-out parade at Chetwode Building</a> · President Secretariat via Press Information Bureau, GODL–India</li>
      <li>The cinematic opening aircraft, cloud plate and AFCAT formation are original generated artwork. Documentary aviation and academy photographs are credited above.</li>
    </ul>
    <p>Licensed Indian aviation photographs appear under the <a href="https://data.gov.in/government-open-data-license-india">Government Open Data License â€“ India</a>. Photographs are cropped for display.</p>
  </main>
}


