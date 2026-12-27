class ApplicationController < ActionController::API
  before_action :authenticate_user!

  attr_reader :current_user, :current_session

  private

  def authenticate_user!
    token = bearer_token
    session = Session.find_by_raw_token(token)

    if session.nil?
      render json: { errors: [ "Authentication required" ] }, status: :unauthorized
      return
    end

    @current_session = session
    @current_user = session.user
    session.touch_last_used!
  end

  def bearer_token
    header = request.authorization
    return nil if header.blank?

    scheme, token = header.split(" ", 2)
    return token if scheme&.casecmp("Bearer")&.zero?

    nil
  end

  def serialize_user(user)
    user.as_json(only: [ :id, :name, :email, :admin ])
  end

  def with_gemini_errors
    yield
  rescue GeminiClient::MissingApiKeyError => e
    render json: { errors: [ e.message ] }, status: :service_unavailable
  rescue GeminiClient::GenerationError => e
    render json: { errors: [ e.message ] }, status: :bad_gateway
  end
end
