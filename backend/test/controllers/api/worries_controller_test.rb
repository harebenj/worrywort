require "test_helper"

class Api::WorriesControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.create!(
      name: "Test User",
      email: "worries_user@example.com",
      password: "password123"
    )
    @other_user = User.create!(
      name: "Other User",
      email: "other_user@example.com",
      password: "password123"
    )
    _, @token = Session.issue_for(@user)
    _, @other_token = Session.issue_for(@other_user)
  end

  test "requires authentication" do
    get "/api/worries", as: :json
    assert_response :unauthorized
  end

  test "creates, lists, shows, updates, and restricts deleting parents with sub-worries" do
    post "/api/worries",
      params: { worry: { content: "I won't be ready for my wedding", notes: "Focus on one vendor per week", initial_intensity: 8 } },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :created
    parent = response.parsed_body["worry"]
    assert_equal "I won't be ready for my wedding", parent["content"]
    assert_equal "Focus on one vendor per week", parent["notes"]
    assert_equal 8, parent["initial_intensity"]
    assert_nil parent["review_intensity"]
    assert_equal "pending", parent["status"]

    post "/api/worries",
      params: {
        worry: {
          content: "Email photographer about timeline",
          parent_id: parent["id"],
          scheduled_for: "2026-12-14"
        }
      },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :created
    child = response.parsed_body["worry"]
    assert_equal parent["id"], child["parent_id"]
    assert_equal "2026-12-14", child["scheduled_for"]
    assert_equal parent["content"], child["parent"]["content"]

    # Show returns parent with sub_worries
    get "/api/worries/#{parent['id']}",
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :success
    detail = response.parsed_body["worry"]
    assert_equal 1, detail["sub_worries"].length
    assert_equal child["id"], detail["sub_worries"].first["id"]
    assert_equal 1, detail["sub_worry_counts"]["total"]
    assert_equal 1, detail["sub_worry_counts"]["pending"]

    # Other user cannot see or modify this worry
    get "/api/worries", headers: { "Authorization" => "Bearer #{@other_token}" }, as: :json
    assert_response :success
    assert_equal 0, response.parsed_body["worries"].length

    get "/api/worries/#{parent['id']}", headers: { "Authorization" => "Bearer #{@other_token}" }, as: :json
    assert_response :not_found

    patch "/api/worries/#{parent['id']}",
      params: { worry: { status: "completed" } },
      headers: { "Authorization" => "Bearer #{@other_token}" },
      as: :json
    assert_response :not_found

    # Parent cannot be deleted while sub-worry exists
    delete "/api/worries/#{parent['id']}",
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :unprocessable_entity
    assert response.parsed_body["errors"].present?

    # Completing parent orphans open sub-worry while keeping resolution_type
    patch "/api/worries/#{parent['id']}",
      params: { worry: { status: "completed", resolution_type: "faded" } },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :success
    assert_equal 0, response.parsed_body["worry"]["sub_worry_counts"]["total"]
    assert_equal "faded", response.parsed_body["worry"]["resolution_type"]

    get "/api/worries/#{child['id']}",
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :success
    assert_nil response.parsed_body["worry"]["parent_id"]

    # Now parent (with 0 remaining sub-worries) and standalone child can both be deleted
    delete "/api/worries/#{parent['id']}",
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :no_content

    delete "/api/worries/#{child['id']}",
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :no_content

    get "/api/worries", headers: { "Authorization" => "Bearer #{@token}" }, as: :json
    assert_equal 0, response.parsed_body["worries"].length
  end

  test "returns 422 on blank worry content" do
    post "/api/worries",
      params: { worry: { content: "" } },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :unprocessable_entity
    assert response.parsed_body["errors"].present?
  end

  test "suggest_sub_worries returns structured suggestions and enforces ownership" do
    worry = @user.worries.create!(content: "Prepare for wedding")

    # Other user cannot request suggestions for this worry
    post "/api/worries/#{worry.id}/suggest_sub_worries",
      headers: { "Authorization" => "Bearer #{@other_token}" },
      as: :json
    assert_response :not_found

    # Missing API key returns 503
    with_singleton_override(WorryBreakdownService, :api_key, -> { nil }) do
      post "/api/worries/#{worry.id}/suggest_sub_worries",
        headers: { "Authorization" => "Bearer #{@token}" },
        as: :json
      assert_response :service_unavailable
      assert response.parsed_body["errors"].present?
    end

    # Valid suggestion response returns 200
    fake_suggestions = [
      { content: "Draft vendor checklist", timing: "this_period" },
      { content: "Email venue coordinator", timing: "next_period" }
    ]
    with_singleton_override(WorryBreakdownService, :suggest_for, ->(_worry) { fake_suggestions }) do
      post "/api/worries/#{worry.id}/suggest_sub_worries",
        headers: { "Authorization" => "Bearer #{@token}" },
        as: :json
      assert_response :success
      body = response.parsed_body["suggestions"]
      assert_equal 2, body.length
      assert_equal "Draft vendor checklist", body[0]["content"]
      assert_equal "next_period", body[1]["timing"]
    end
  end

  test "similar_worries returns matched past worries, enforces ownership, and handles missing key" do
    current = @user.worries.create!(content: "Nervous about team demo", category: "non_actionable")
    past = @user.worries.create!(
      content: "Worried before client pitch",
      status: "completed",
      resolution_type: "faded",
      notes: "Felt calmer after practicing opening lines",
      initial_intensity: 7,
      review_intensity: 2,
      completed_at: 2.days.ago
    )

    # Other user cannot inspect this worry's past perspectives
    post "/api/worries/#{current.id}/similar_worries",
      headers: { "Authorization" => "Bearer #{@other_token}" },
      as: :json
    assert_response :not_found

    # Missing API key when candidates exist returns 503
    with_singleton_override(PastPerspectivesService, :api_key, -> { nil }) do
      post "/api/worries/#{current.id}/similar_worries",
        headers: { "Authorization" => "Bearer #{@token}" },
        as: :json
      assert_response :service_unavailable
      assert response.parsed_body["errors"].present?
    end

    # Valid response returns Postgres-backed fields + reason + checked_count
    fake_result = {
      matches: [
        {
          id: past.id,
          content: past.content,
          category: past.category,
          resolution_type: "faded",
          notes: past.notes,
          initial_intensity: 7,
          review_intensity: 2,
          completed_at: past.completed_at,
          reason: "Same speaking anxiety before a live group."
        }
      ],
      checked_count: 1
    }
    with_singleton_override(PastPerspectivesService, :find_for, ->(_worry) { fake_result }) do
      post "/api/worries/#{current.id}/similar_worries",
        headers: { "Authorization" => "Bearer #{@token}" },
        as: :json
      assert_response :success
      assert_equal 1, response.parsed_body["checked_count"]
      matches = response.parsed_body["matches"]
      assert_equal 1, matches.length
      assert_equal past.id, matches[0]["id"]
      assert_equal "faded", matches[0]["resolution_type"]
      assert_equal "Same speaking anxiety before a live group.", matches[0]["reason"]
    end
  end

  private

  def with_singleton_override(target, method_name, replacement)
    original = target.method(method_name)
    target.define_singleton_method(method_name, replacement)
    yield
  ensure
    target.define_singleton_method(method_name, original) if original
  end
end
