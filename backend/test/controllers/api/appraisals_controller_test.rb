require "test_helper"

class Api::AppraisalsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.create!(
      name: "Test User",
      email: "appraisals_api@example.com",
      password: "password123"
    )
    @other_user = User.create!(
      name: "Other User",
      email: "other_appraisals_api@example.com",
      password: "password123"
    )
    _, @token = Session.issue_for(@user)
    _, @other_token = Session.issue_for(@other_user)
  end

  test "requires authentication" do
    get "/api/appraisals", as: :json
    assert_response :unauthorized
  end

  test "creates, lists, updates fact with linked worry, reappraises opinion, and deletes" do
    post "/api/appraisals",
      params: {
        appraisal: {
          situation: "Coworker sighed about a tough task",
          automatic_appraisal: "Because I know how to do it, I must take it on",
          emotion: "Guilt",
          initial_intensity: 7
        }
      },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :created
    created = response.parsed_body["appraisal"]
    assert_equal "pending", created["status"]
    assert_equal "Guilt", created["emotion"]
    assert_equal 7, created["initial_intensity"]

    # Ownership scoping
    get "/api/appraisals", headers: { "Authorization" => "Bearer #{@other_token}" }, as: :json
    assert_response :success
    assert_equal 0, response.parsed_body["appraisals"].length

    patch "/api/appraisals/#{created['id']}",
      params: { appraisal: { classification: "opinion" } },
      headers: { "Authorization" => "Bearer #{@other_token}" },
      as: :json
    assert_response :not_found

    # Complete as opinion with reappraisal and lower review intensity
    patch "/api/appraisals/#{created['id']}",
      params: {
        appraisal: {
          status: "completed",
          classification: "opinion",
          reappraisal_prompt_used: "Am I assuming that because I can help, I must or should help?",
          reappraisal: "Being capable does not make me responsible for their workload.",
          additional_evidence: "Two sprints ago they finished a harder deck on their own.",
          coping_statement: "Even if they ask for help, I can offer 15 minutes of guidance instead of taking over.",
          review_intensity: 3
        }
      },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :success
    updated = response.parsed_body["appraisal"]
    assert_equal "completed", updated["status"]
    assert_equal "opinion", updated["classification"]
    assert_equal "Two sprints ago they finished a harder deck on their own.", updated["additional_evidence"]
    assert_equal "Even if they ask for help, I can offer 15 minutes of guidance instead of taking over.", updated["coping_statement"]
    assert_equal 3, updated["review_intensity"]
    assert_not_nil updated["completed_at"]

    # Filter by status
    get "/api/appraisals?status=completed", headers: { "Authorization" => "Bearer #{@token}" }, as: :json
    assert_response :success
    assert_equal 1, response.parsed_body["appraisals"].length

    # Link a worry on fact problem_solve
    worry = @user.worries.create!(content: "Clarify handoff scope tomorrow", category: "actionable")
    patch "/api/appraisals/#{created['id']}",
      params: {
        appraisal: {
          classification: "fact",
          fact_response: "problem_solve",
          linked_worry_id: worry.id
        }
      },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :success
    assert_equal worry.id, response.parsed_body["appraisal"]["linked_worry_id"]
    assert_equal "Clarify handoff scope tomorrow", response.parsed_body["appraisal"]["linked_worry"]["content"]

    delete "/api/appraisals/#{created['id']}",
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :no_content
  end

  test "returns 422 on blank fields" do
    post "/api/appraisals",
      params: { appraisal: { situation: "", automatic_appraisal: "x", emotion: "Anxiety" } },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :unprocessable_entity
  end

  test "similar_proof enforces ownership, handles missing api key, and returns matches" do
    current = @user.appraisals.create!(
      situation: "Friend stressed",
      automatic_appraisal: "I must fix it",
      emotion: "Guilt",
      initial_intensity: 7
    )
    @user.worries.create!(
      content: "Worried about saying no last month",
      status: "completed",
      resolution_type: "faded",
      completed_at: 2.days.ago
    )

    post "/api/appraisals/#{current.id}/similar_proof",
      headers: { "Authorization" => "Bearer #{@other_token}" },
      as: :json
    assert_response :not_found

    original_key = AppraisalProofService.method(:api_key)
    AppraisalProofService.define_singleton_method(:api_key) { nil }
    begin
      post "/api/appraisals/#{current.id}/similar_proof",
        headers: { "Authorization" => "Bearer #{@token}" },
        as: :json
      assert_response :service_unavailable
    ensure
      AppraisalProofService.define_singleton_method(:api_key, original_key)
    end

    fake_result = {
      matches: [
        {
          ref: "worry:1",
          source_type: "worry",
          id: 1,
          title: "Worried about saying no last month",
          subtitle: nil,
          resolution_label: "Faded on its own",
          resolution_type: "faded",
          category: "non_actionable",
          emotion: nil,
          notes: "Turned out fine",
          initial_intensity: 7,
          review_intensity: 2,
          completed_at: 2.days.ago,
          reason: "Setting boundaries worked well before."
        }
      ],
      checked_count: 1
    }

    original_find = AppraisalProofService.method(:find_for)
    AppraisalProofService.define_singleton_method(:find_for) { |_a| fake_result }
    begin
      post "/api/appraisals/#{current.id}/similar_proof",
        headers: { "Authorization" => "Bearer #{@token}" },
        as: :json
      assert_response :success
      assert_equal 1, response.parsed_body["checked_count"]
      assert_equal "worry:1", response.parsed_body["matches"][0]["ref"]
    ensure
      AppraisalProofService.define_singleton_method(:find_for, original_find)
    end
  end
end
