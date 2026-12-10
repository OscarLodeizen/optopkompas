# Expected outputs are draft interpretations, not legally reviewed or engine-validated.
Feature: Bbl 2.27 lid 1 b only (not definitive exemption)

  Background:
    Given the calculation date is "2026-12-06"

  Scenario: All four conditions for lid 1 b hold
    Given the following parameters:
      | gedeeltelijk_vernieuwen_veranderen_vergroten | true |
      | draagconstructie_wijzigt | false |
      | brandcompartimentindeling_wijzigt | false |
      | gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering | false |
    When I evaluate "bbl_227_lid1b_uitzonderingsvoorwaarden" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_227_lid1b_uitzonderingsvoorwaarden" is true

  Scenario: Condition gedeeltelijk_vernieuwen_veranderen_vergroten prevents this exception
    Given the following parameters:
      | gedeeltelijk_vernieuwen_veranderen_vergroten | false |
      | draagconstructie_wijzigt | false |
      | brandcompartimentindeling_wijzigt | false |
      | gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering | false |
    When I evaluate "bbl_227_lid1b_uitzonderingsvoorwaarden" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_227_lid1b_uitzonderingsvoorwaarden" is false

  Scenario: Unknown condition gedeeltelijk_vernieuwen_veranderen_vergroten
    Given the following parameters:
      | draagconstructie_wijzigt | false |
      | brandcompartimentindeling_wijzigt | false |
      | gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering | false |
    When I evaluate "bbl_227_lid1b_uitzonderingsvoorwaarden" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_227_lid1b_uitzonderingsvoorwaarden" is unknown for lack of "gedeeltelijk_vernieuwen_veranderen_vergroten"

  Scenario: Condition draagconstructie_wijzigt prevents this exception
    Given the following parameters:
      | gedeeltelijk_vernieuwen_veranderen_vergroten | true |
      | draagconstructie_wijzigt | true |
      | brandcompartimentindeling_wijzigt | false |
      | gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering | false |
    When I evaluate "bbl_227_lid1b_uitzonderingsvoorwaarden" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_227_lid1b_uitzonderingsvoorwaarden" is false

  Scenario: Unknown condition draagconstructie_wijzigt
    Given the following parameters:
      | gedeeltelijk_vernieuwen_veranderen_vergroten | true |
      | brandcompartimentindeling_wijzigt | false |
      | gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering | false |
    When I evaluate "bbl_227_lid1b_uitzonderingsvoorwaarden" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_227_lid1b_uitzonderingsvoorwaarden" is unknown for lack of "draagconstructie_wijzigt"

  Scenario: Condition brandcompartimentindeling_wijzigt prevents this exception
    Given the following parameters:
      | gedeeltelijk_vernieuwen_veranderen_vergroten | true |
      | draagconstructie_wijzigt | false |
      | brandcompartimentindeling_wijzigt | true |
      | gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering | false |
    When I evaluate "bbl_227_lid1b_uitzonderingsvoorwaarden" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_227_lid1b_uitzonderingsvoorwaarden" is false

  Scenario: Unknown condition brandcompartimentindeling_wijzigt
    Given the following parameters:
      | gedeeltelijk_vernieuwen_veranderen_vergroten | true |
      | draagconstructie_wijzigt | false |
      | gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering | false |
    When I evaluate "bbl_227_lid1b_uitzonderingsvoorwaarden" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_227_lid1b_uitzonderingsvoorwaarden" is unknown for lack of "brandcompartimentindeling_wijzigt"

  Scenario: Condition gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering prevents this exception
    Given the following parameters:
      | gedeeltelijk_vernieuwen_veranderen_vergroten | true |
      | draagconstructie_wijzigt | false |
      | brandcompartimentindeling_wijzigt | false |
      | gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering | true |
    When I evaluate "bbl_227_lid1b_uitzonderingsvoorwaarden" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_227_lid1b_uitzonderingsvoorwaarden" is false

  Scenario: Unknown condition gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering
    Given the following parameters:
      | gedeeltelijk_vernieuwen_veranderen_vergroten | true |
      | draagconstructie_wijzigt | false |
      | brandcompartimentindeling_wijzigt | false |
    When I evaluate "bbl_227_lid1b_uitzonderingsvoorwaarden" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_227_lid1b_uitzonderingsvoorwaarden" is unknown for lack of "gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering"

  Scenario: Known structural change despite unknown facade
    Given the following parameters:
      | gedeeltelijk_vernieuwen_veranderen_vergroten | true |
      | draagconstructie_wijzigt | true |
      | brandcompartimentindeling_wijzigt | false |
    When I evaluate "bbl_227_lid1b_uitzonderingsvoorwaarden" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_227_lid1b_uitzonderingsvoorwaarden" is false

