Feature: End only the process I chose
  As a person ending a program, I want each action confirmed and scoped to
  its original process identity so a reused PID cannot stop another program.
  Requirements: stories 007, 008, 009 and 010 in requirements/index.md.

  Scenario: Cancelling an ending sends no request
    Given I have selected a managed process
    When I ask it to terminate and dismiss the named confirmation
    Then the provider receives no ending request and the process remains

  Scenario: Terminate and Force Terminate remain separate requests
    Given I have selected a managed process that ignores ordinary termination
    When I confirm Terminate
    Then the provider receives exactly one ordinary termination request for that identity
    And the inspector reports the request while the process remains running
    When I explicitly confirm Force Terminate
    Then the provider receives exactly one force termination request for that identity
    And the inspector reports the result and the process leaves the list

  Scenario: A PID is reused while confirmation is open
    Given I have opened a confirmation to end a managed process
    And a replacement process takes its PID before I confirm
    When I confirm the ending
    Then the replacement is still running
    And I see why the chosen process could not be ended

  Scenario: An observe-only row can be inspected but cannot be ended
    Given the provider reported an observe-only process
    When I inspect that process
    Then I can see its details but cannot request either ending

  Scenario: Refuse cross-origin browser endings
    Given I have opened Processes
    When a different browser origin attempts to end a process
    Then the request is refused before it reaches the provider
