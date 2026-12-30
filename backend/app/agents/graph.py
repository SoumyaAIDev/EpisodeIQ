"""The LangGraph state machine.

    agent --(read-only tool calls)--> tools --> (agent, or approval if an email is pending)
    agent --(send_email only)-------> approval --(interrupt: wait for a human)--> agent
    approval --(another email is pending)--> approval
    agent --(no tool calls)---------> END
"""

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage, SystemMessage, ToolMessage
from langchain_core.tools import BaseTool
from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt

from app.agents.state import AgentState
from app.agents.tools import SEND_EMAIL

REJECTED = "The user rejected this email, so it was NOT sent. Tell the user it was not sent."


def _last_ai_message(state: AgentState) -> AIMessage | None:
    for message in reversed(state["messages"]):
        if isinstance(message, AIMessage):
            return message
    return None


def _pending_emails(state: AgentState) -> list[dict]:
    """send_email calls from the last AI message that have no result yet."""
    ai = _last_ai_message(state)
    if ai is None:
        return []
    answered = {
        m.tool_call_id for m in state["messages"] if isinstance(m, ToolMessage)
    }
    return [
        call
        for call in ai.tool_calls
        if call["name"] == SEND_EMAIL and call["id"] not in answered
    ]


def _run_tool(tool: BaseTool | None, name: str, args: dict) -> str:
    if tool is None:
        return f"Error: unknown tool '{name}'."
    try:
        return str(tool.invoke(args))
    except Exception as exc:  # report errors to the agent instead of crashing the run
        return f"Error while running {name}: {exc}"


def build_graph(
    model: BaseChatModel,
    tools: list[BaseTool],
    system_prompt: str,
    checkpointer=None,
):
    tools_by_name = {t.name: t for t in tools}
    model_with_tools = model.bind_tools(tools)

    def agent_node(state: AgentState) -> dict:
        """Ask the LLM what to do next, given the whole conversation so far."""
        response = model_with_tools.invoke(
            [SystemMessage(content=system_prompt), *state["messages"]]
        )
        return {"messages": [response]}

    def tools_node(state: AgentState) -> dict:
        """Run every read-only tool the LLM asked for (send_email waits for approval)."""
        ai = _last_ai_message(state)
        results = [
            ToolMessage(
                content=_run_tool(
                    tools_by_name.get(call["name"]),
                    call["name"],
                    call["args"],
                ),
                tool_call_id=call["id"],
                name=call["name"],
            )
            for call in ai.tool_calls
            if call["name"] != SEND_EMAIL
        ]
        return {"messages": results}

    def approval_node(state: AgentState) -> dict:
        """Pause the graph until a human approves or rejects ONE email.

        LangGraph re-runs the whole node when it resumes. Handling a single email per visit
        saves its result before the next pause, so an approved email is never sent again.
        """
        call = _pending_emails(state)[0]
        decision = interrupt(
            {
                "tool": SEND_EMAIL,
                "tool_call_id": call["id"],
                "args": call["args"],
            }
        )
        approved = (
            bool(decision.get("approved"))
            if isinstance(decision, dict)
            else bool(decision)
        )
        content = (
            _run_tool(
                tools_by_name.get(SEND_EMAIL),
                SEND_EMAIL,
                call["args"],
            )
            if approved
            else REJECTED
        )
        return {
            "messages": [
                ToolMessage(
                    content=content,
                    tool_call_id=call["id"],
                    name=SEND_EMAIL,
                )
            ]
        }

    def route_after_agent(state: AgentState) -> str:
        last = state["messages"][-1]
        calls = getattr(last, "tool_calls", None) or []
        if not calls:
            return END
        return (
            "tools"
            if any(c["name"] != SEND_EMAIL for c in calls)
            else "approval"
        )

    def route_to_pending_email(state: AgentState) -> str:
        return "approval" if _pending_emails(state) else "agent"

    builder = StateGraph(AgentState)
    builder.add_node("agent", agent_node)
    builder.add_node("tools", tools_node)
    builder.add_node("approval", approval_node)
    builder.add_edge(START, "agent")
    builder.add_conditional_edges(
        "agent",
        route_after_agent,
        ["tools", "approval", END],
    )
    builder.add_conditional_edges(
        "tools",
        route_to_pending_email,
        ["approval", "agent"],
    )
    builder.add_conditional_edges(
        "approval",
        route_to_pending_email,
        ["approval", "agent"],
    )
    return builder.compile(checkpointer=checkpointer)