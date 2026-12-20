module Api
  class WorryPeriodSessionsController < ApplicationController
    before_action :set_session, only: [ :update ]

    def index
      sessions = current_user.worry_period_sessions.recent_first.limit(30)
      render json: { sessions: sessions.map { |s| serialize_session(s) } }
    end

    def create
      session = current_user.worry_period_sessions.new(create_params)
      session.completed_at ||= Time.current
      session.session_date ||= Time.current.in_time_zone(current_user.settings_record.time_zone_object).to_date

      if session.save
        render json: { session: serialize_session(session) }, status: :created
      else
        render json: { errors: session.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def update
      if @worry_period_session.update(update_params)
        render json: { session: serialize_session(@worry_period_session) }
      else
        render json: { errors: @worry_period_session.errors.full_messages }, status: :unprocessable_entity
      end
    end

    private

    def set_session
      @worry_period_session = current_user.worry_period_sessions.find(params[:id])
    rescue ActiveRecord::RecordNotFound
      render json: { errors: [ "Worry period session not found" ] }, status: :not_found
    end

    def create_params
      params.require(:worry_period_session).permit(
        :session_date,
        :duration_minutes,
        :resolved_count,
        :faded_count,
        :broken_down_count,
        :grounding_activity,
        :completed_at
      )
    end

    def update_params
      params.require(:worry_period_session).permit(
        :duration_minutes,
        :resolved_count,
        :faded_count,
        :broken_down_count,
        :grounding_activity,
        :completed_at
      )
    end

    def serialize_session(session)
      {
        id: session.id,
        session_date: session.session_date.iso8601,
        duration_minutes: session.duration_minutes,
        resolved_count: session.resolved_count,
        faded_count: session.faded_count,
        broken_down_count: session.broken_down_count,
        grounding_activity: session.grounding_activity,
        completed_at: session.completed_at,
        created_at: session.created_at,
        updated_at: session.updated_at
      }
    end
  end
end
