Feature: Rotterdam parking policy article 17 — optopping pathway only

  Background:
    Given the calculation date is "2026-12-06"

  Scenario: All optopping conditions reported
    Given the following parameters:
      | parking_policy_applies | true |
      | residential_optopping | true |
      | parking_shortfall | true |
      | discounts_insufficient | true |
      | onsite_impossible | true |
      | alternative_impossible | true |
      | parking_justification | true |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is true

  Scenario: Condition parking_policy_applies is not met
    Given the following parameters:
      | parking_policy_applies | false |
      | residential_optopping | true |
      | parking_shortfall | true |
      | discounts_insufficient | true |
      | onsite_impossible | true |
      | alternative_impossible | true |
      | parking_justification | true |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is false

  Scenario: Condition parking_policy_applies unknown
    Given the following parameters:
      | residential_optopping | true |
      | parking_shortfall | true |
      | discounts_insufficient | true |
      | onsite_impossible | true |
      | alternative_impossible | true |
      | parking_justification | true |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is unknown for lack of "parking_policy_applies"

  Scenario: Condition residential_optopping is not met
    Given the following parameters:
      | parking_policy_applies | true |
      | residential_optopping | false |
      | parking_shortfall | true |
      | discounts_insufficient | true |
      | onsite_impossible | true |
      | alternative_impossible | true |
      | parking_justification | true |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is false

  Scenario: Condition residential_optopping unknown
    Given the following parameters:
      | parking_policy_applies | true |
      | parking_shortfall | true |
      | discounts_insufficient | true |
      | onsite_impossible | true |
      | alternative_impossible | true |
      | parking_justification | true |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is unknown for lack of "residential_optopping"

  Scenario: Condition parking_shortfall is not met
    Given the following parameters:
      | parking_policy_applies | true |
      | residential_optopping | true |
      | parking_shortfall | false |
      | discounts_insufficient | true |
      | onsite_impossible | true |
      | alternative_impossible | true |
      | parking_justification | true |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is false

  Scenario: Condition parking_shortfall unknown
    Given the following parameters:
      | parking_policy_applies | true |
      | residential_optopping | true |
      | discounts_insufficient | true |
      | onsite_impossible | true |
      | alternative_impossible | true |
      | parking_justification | true |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is unknown for lack of "parking_shortfall"

  Scenario: Condition discounts_insufficient is not met
    Given the following parameters:
      | parking_policy_applies | true |
      | residential_optopping | true |
      | parking_shortfall | true |
      | discounts_insufficient | false |
      | onsite_impossible | true |
      | alternative_impossible | true |
      | parking_justification | true |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is false

  Scenario: Condition discounts_insufficient unknown
    Given the following parameters:
      | parking_policy_applies | true |
      | residential_optopping | true |
      | parking_shortfall | true |
      | onsite_impossible | true |
      | alternative_impossible | true |
      | parking_justification | true |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is unknown for lack of "discounts_insufficient"

  Scenario: Condition onsite_impossible is not met
    Given the following parameters:
      | parking_policy_applies | true |
      | residential_optopping | true |
      | parking_shortfall | true |
      | discounts_insufficient | true |
      | onsite_impossible | false |
      | alternative_impossible | true |
      | parking_justification | true |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is false

  Scenario: Condition onsite_impossible unknown
    Given the following parameters:
      | parking_policy_applies | true |
      | residential_optopping | true |
      | parking_shortfall | true |
      | discounts_insufficient | true |
      | alternative_impossible | true |
      | parking_justification | true |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is unknown for lack of "onsite_impossible"

  Scenario: Condition alternative_impossible is not met
    Given the following parameters:
      | parking_policy_applies | true |
      | residential_optopping | true |
      | parking_shortfall | true |
      | discounts_insufficient | true |
      | onsite_impossible | true |
      | alternative_impossible | false |
      | parking_justification | true |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is false

  Scenario: Condition alternative_impossible unknown
    Given the following parameters:
      | parking_policy_applies | true |
      | residential_optopping | true |
      | parking_shortfall | true |
      | discounts_insufficient | true |
      | onsite_impossible | true |
      | parking_justification | true |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is unknown for lack of "alternative_impossible"

  Scenario: Lid 2 evidence not yet available does not decide lid 1b
    Given the following parameters:
      | parking_policy_applies | true |
      | residential_optopping | true |
      | parking_shortfall | true |
      | discounts_insufficient | true |
      | onsite_impossible | true |
      | alternative_impossible | true |
      | parking_justification | false |
    When I evaluate "art17_optopping_voorwaarden_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_optopping_voorwaarden_gemeld" is true

  Scenario: No supporting evidence reported
    Given the following parameters:
      | parking_justification | false |
    When I evaluate "art17_onderbouwing_gemeld" of "rotterdam_parkeernormen_2025"
    Then output "art17_onderbouwing_gemeld" is false
