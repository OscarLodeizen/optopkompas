# Expected outputs are draft interpretations, not legally reviewed or engine-validated.
Feature: Bbl 2.25 designation criteria (not final permit duty)

  Background:
    Given the calculation date is "2026-12-06"

  Scenario: Exactly five metres and no other criterion
    Given the following parameters:
      | bouwactiviteit_met_dak | true |
      | niet_op_grond | false |
      | hoogte_m | 5 |
      | verblijfsgebied_tweede_of_hoger | false |
      | niet_grondgebonden_buitenruimte | false |
      | wordt_hoofdgebouw | false |
      | weg_spoor_water_over_bouwwerk | false |
    When I evaluate "bbl_225_aanwijzingscriterium_met_dak" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_225_aanwijzingscriterium_met_dak" is false

  Scenario: Just above five metres
    Given the following parameters:
      | bouwactiviteit_met_dak | true |
      | niet_op_grond | false |
      | hoogte_m | 5.01 |
      | verblijfsgebied_tweede_of_hoger | false |
      | niet_grondgebonden_buitenruimte | false |
      | wordt_hoofdgebouw | false |
      | weg_spoor_water_over_bouwwerk | false |
    When I evaluate "bbl_225_aanwijzingscriterium_met_dak" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_225_aanwijzingscriterium_met_dak" is true

  Scenario: Just below five metres
    Given the following parameters:
      | bouwactiviteit_met_dak | true |
      | niet_op_grond | false |
      | hoogte_m | 4.99 |
      | verblijfsgebied_tweede_of_hoger | false |
      | niet_grondgebonden_buitenruimte | false |
      | wordt_hoofdgebouw | false |
      | weg_spoor_water_over_bouwwerk | false |
    When I evaluate "bbl_225_aanwijzingscriterium_met_dak" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_225_aanwijzingscriterium_met_dak" is false

  Scenario: Criterion niet_op_grond independently holds
    Given the following parameters:
      | bouwactiviteit_met_dak | true |
      | niet_op_grond | true |
      | hoogte_m | 5 |
      | verblijfsgebied_tweede_of_hoger | false |
      | niet_grondgebonden_buitenruimte | false |
      | wordt_hoofdgebouw | false |
      | weg_spoor_water_over_bouwwerk | false |
    When I evaluate "bbl_225_aanwijzingscriterium_met_dak" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_225_aanwijzingscriterium_met_dak" is true

  Scenario: Criterion verblijfsgebied_tweede_of_hoger independently holds
    Given the following parameters:
      | bouwactiviteit_met_dak | true |
      | niet_op_grond | false |
      | hoogte_m | 5 |
      | verblijfsgebied_tweede_of_hoger | true |
      | niet_grondgebonden_buitenruimte | false |
      | wordt_hoofdgebouw | false |
      | weg_spoor_water_over_bouwwerk | false |
    When I evaluate "bbl_225_aanwijzingscriterium_met_dak" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_225_aanwijzingscriterium_met_dak" is true

  Scenario: Criterion niet_grondgebonden_buitenruimte independently holds
    Given the following parameters:
      | bouwactiviteit_met_dak | true |
      | niet_op_grond | false |
      | hoogte_m | 5 |
      | verblijfsgebied_tweede_of_hoger | false |
      | niet_grondgebonden_buitenruimte | true |
      | wordt_hoofdgebouw | false |
      | weg_spoor_water_over_bouwwerk | false |
    When I evaluate "bbl_225_aanwijzingscriterium_met_dak" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_225_aanwijzingscriterium_met_dak" is true

  Scenario: Criterion wordt_hoofdgebouw independently holds
    Given the following parameters:
      | bouwactiviteit_met_dak | true |
      | niet_op_grond | false |
      | hoogte_m | 5 |
      | verblijfsgebied_tweede_of_hoger | false |
      | niet_grondgebonden_buitenruimte | false |
      | wordt_hoofdgebouw | true |
      | weg_spoor_water_over_bouwwerk | false |
    When I evaluate "bbl_225_aanwijzingscriterium_met_dak" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_225_aanwijzingscriterium_met_dak" is true

  Scenario: Criterion weg_spoor_water_over_bouwwerk independently holds
    Given the following parameters:
      | bouwactiviteit_met_dak | true |
      | niet_op_grond | false |
      | hoogte_m | 5 |
      | verblijfsgebied_tweede_of_hoger | false |
      | niet_grondgebonden_buitenruimte | false |
      | wordt_hoofdgebouw | false |
      | weg_spoor_water_over_bouwwerk | true |
    When I evaluate "bbl_225_aanwijzingscriterium_met_dak" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_225_aanwijzingscriterium_met_dak" is true

  Scenario: No roof despite a criterion
    Given the following parameters:
      | bouwactiviteit_met_dak | false |
      | niet_op_grond | false |
      | hoogte_m | 20 |
      | verblijfsgebied_tweede_of_hoger | false |
      | niet_grondgebonden_buitenruimte | false |
      | wordt_hoofdgebouw | false |
      | weg_spoor_water_over_bouwwerk | false |
    When I evaluate "bbl_225_aanwijzingscriterium_met_dak" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_225_aanwijzingscriterium_met_dak" is false

  Scenario: Unknown height and no other criterion
    Given the following parameters:
      | bouwactiviteit_met_dak | true |
      | niet_op_grond | false |
      | verblijfsgebied_tweede_of_hoger | false |
      | niet_grondgebonden_buitenruimte | false |
      | wordt_hoofdgebouw | false |
      | weg_spoor_water_over_bouwwerk | false |
    When I evaluate "bbl_225_aanwijzingscriterium_met_dak" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_225_aanwijzingscriterium_met_dak" is unknown for lack of "hoogte_m"

  Scenario: Unknown roof despite known height
    Given the following parameters:
      | niet_op_grond | false |
      | hoogte_m | 20 |
      | verblijfsgebied_tweede_of_hoger | false |
      | niet_grondgebonden_buitenruimte | false |
      | wordt_hoofdgebouw | false |
      | weg_spoor_water_over_bouwwerk | false |
    When I evaluate "bbl_225_aanwijzingscriterium_met_dak" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_225_aanwijzingscriterium_met_dak" is unknown for lack of "bouwactiviteit_met_dak"

  Scenario: Known criterion despite unknown height
    Given the following parameters:
      | bouwactiviteit_met_dak | true |
      | niet_op_grond | true |
      | verblijfsgebied_tweede_of_hoger | false |
      | niet_grondgebonden_buitenruimte | false |
      | wordt_hoofdgebouw | false |
      | weg_spoor_water_over_bouwwerk | false |
    When I evaluate "bbl_225_aanwijzingscriterium_met_dak" of "besluit_bouwwerken_leefomgeving"
    Then output "bbl_225_aanwijzingscriterium_met_dak" is true

